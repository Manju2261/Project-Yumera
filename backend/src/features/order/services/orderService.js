import mongoose from "mongoose";
import crypto from "crypto";
import razorpayInstance from "../../../config/razorpay.js";
import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import Cart from "../../cart/models/Cart.js";
import CartItem from "../../cart/models/CartItem.js";
import Variant from "../../product/models/Variant.js";
import User from "../../authentication/models/User.js";
import { getProductImageUrlService } from "../../product/services/productS3Service.js";
import {
    getOrCreateWallet,
    creditWalletService,
    debitWalletService,
} from "../../wallet/services/walletService.js";
import Coupon from "../../coupon/models/Coupon.js";
import { validateAndCalculateCouponService } from "../../coupon/services/couponService.js";
import { getBestOfferForProductService } from "../../offer/services/offerService.js";

const FREE_SHIPPING_THRESHOLD = 1499;
const SHIPPING_FEE = 99;

//To generate a unique order number for every order
const generateOrderNumber = () => {
    const year = new Date().getFullYear();
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `ORD-${year}-${randomPart}`;
};

//To fetch the user's selected cart items for checkout
const getSelectedCartItems = async (userId, cartItemIds = []) => {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
        throw new Error("Your cart is empty");
    }

    const query = { cartId: cart._id };
    if (Array.isArray(cartItemIds) && cartItemIds.length > 0) {
        query._id = { $in: cartItemIds };
    }

    const cartItems = await CartItem.find(query)
        .populate({
            path: "productId",
            populate: {
                path: "subcategoryId",
                select: "isActive categoryId",
                populate: { path: "categoryId", select: "isActive" },
            },
        })
        .populate("variantId")
        .lean();

    if (cartItems.length === 0) {
        throw new Error("No items selected for checkout");
    }

    return cartItems;
};

//To validate product availability and stock, subtotal, discount, shipping fee, tax and final total
const calculateOrderSummary = async (cartItems, couponCode = "") => {
    let subtotal = 0;
    let discount = 0;

    const preparedItems = await Promise.all(
        cartItems.map(async (item) => {
            const product = item.productId;
            const variant = item.variantId;

            const isAvailable = Boolean(
                product &&
                product.isActive &&
                product.subcategoryId?.isActive &&
                product.subcategoryId?.categoryId?.isActive &&
                variant
            );

            if (!isAvailable) {
                throw new Error(
                    `${product?.name || "A product"} is currently unavailable`
                );
            }

            if (variant.stock < item.quantity) {
                throw new Error(
                    `Only ${variant.stock} left in stock for ${product.name}`
                );
            }

            const baseUnitPrice =
                variant.price ?? product.discountPrice ?? product.price ?? 0;
            const originalPrice =
                variant.originalPrice ?? product.price ?? baseUnitPrice;

            // Compare Product Offer vs Category Offer and pick the largest discount
            const categoryId = product.subcategoryId?.categoryId?._id || null;
            const bestOffer = await getBestOfferForProductService(
                product._id,
                categoryId
            );
            const offerPrice = bestOffer
                ? Math.round(
                    originalPrice * (1 - bestOffer.discountPercentage / 100)
                )
                : baseUnitPrice;

            // Apply whichever gives the customer the lowest price (largest discount)
            const isOfferApplied = Boolean(
                bestOffer && offerPrice <= baseUnitPrice
            );
            const unitPrice = isOfferApplied ? offerPrice : baseUnitPrice;
            const itemOriginalTotal = originalPrice * item.quantity;
            const itemTotal = unitPrice * item.quantity;
            const itemDiscount = Math.max(
                0,
                (originalPrice - unitPrice) * item.quantity
            );

            subtotal += itemOriginalTotal;
            discount += itemDiscount;

            const imageKey = product.images?.[0] || "";
            const imageUrl = imageKey
                ? await getProductImageUrlService(imageKey)
                : "";

            return {
                cartItemId: item._id,
                productId: product._id,
                variantId: variant._id,
                name: product.name,
                size: variant.size || "",
                imageKey,
                imageUrl,
                originalPrice,
                price: unitPrice,
                quantity: item.quantity,
                itemTotal,
                appliedOfferName: isOfferApplied ? bestOffer.name : "",
                appliedOfferPercentage: isOfferApplied
                    ? bestOffer.discountPercentage
                    : 0,
            };
        })
    );

    const discountedSubtotal = subtotal - discount;
    const shippingFee =
        discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const taxAmount = Math.round(discountedSubtotal * 0.18);

    let appliedCoupon = null;
    let couponDiscount = 0;
    if (couponCode && String(couponCode).trim()) {
        const result = await validateAndCalculateCouponService(
            couponCode,
            discountedSubtotal
        );
        appliedCoupon = result.coupon;

        // Cap combined discount (offer + coupon) at 80% of original subtotal
        const maxAllowedTotalDiscount = Math.round(subtotal * 0.8);
        const remainingDiscountAllowance = Math.max(
            0,
            maxAllowedTotalDiscount - discount
        );
        couponDiscount = Math.min(
            result.couponDiscount,
            remainingDiscountAllowance
        );
    }

    const total = Math.max(
        0,
        discountedSubtotal + shippingFee + taxAmount - couponDiscount
    );

    return {
        items: preparedItems,
        subtotal,
        discount,
        couponId: appliedCoupon?._id || null,
        couponCode: appliedCoupon?.code || "",
        couponDiscount,
        shippingFee,
        taxAmount,
        total,
    };
};

//To fetch Checkout summary before placing the order
export const getCheckoutSummaryService = async (userId, cartItemIds = []) => {
    const user = await User.findById(userId).select("addresses").lean();
    if (!user) {
        throw new Error("User not found");
    }

    const cartItems = await getSelectedCartItems(userId, cartItemIds);
    const summary = await calculateOrderSummary(cartItems);

    return {
        addresses: user.addresses || [],
        ...summary,
    };
};

//To validate the delivery Summary
export const placeOrderService = async (
    userId,
    addressId,
    cartItemIds = [],
    paymentDetails = null,
    couponCode = ""
) => {
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
        throw new Error("Please select a valid delivery address");
    }

    const user = await User.findById(userId).select("addresses").lean();
    if (!user) {
        throw new Error("User not found");
    }

    const selectedAddress = user.addresses.find(
        (address) => address._id.toString() === addressId
    );
    if (!selectedAddress) {
        throw new Error("Selected address not found");
    }

    const cartItems = await getSelectedCartItems(userId, cartItemIds);
    const summary = await calculateOrderSummary(cartItems, couponCode);

    // Reduce stock for each ordered variant
    for (const item of summary.items) {
        const updatedVariant = await Variant.findOneAndUpdate(
            { _id: item.variantId, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true }
        );

        if (!updatedVariant) {
            throw new Error(`Insufficient stock for ${item.name}`);
        }
    }

    // Increase coupon usage count if a coupon was applied
    if (summary.couponId) {
        await Coupon.findByIdAndUpdate(summary.couponId, {
            $inc: { usedCount: 1 },
        });
    }

    //Create the order
    const order = await Order.create({
        orderNumber: generateOrderNumber(),
        userId,
        addressId: selectedAddress._id,
        subtotal: summary.subtotal,
        discount: summary.discount,
        couponId: summary.couponId,
        couponCode: summary.couponCode,
        couponDiscount: summary.couponDiscount,
        shippingFee: summary.shippingFee,
        taxAmount: summary.taxAmount,
        total: summary.total,
        paymentMethod: paymentDetails?.paymentMethod || "COD",
        paymentStatus: paymentDetails?.paymentStatus || "pending",
        razorpayOrderId: paymentDetails?.razorpayOrderId || "",
        razorpayPaymentId: paymentDetails?.razorpayPaymentId || "",
        razorpaySignature: paymentDetails?.razorpaySignature || "",
        status: "pending",
        shippingAddress: {
            fullName: selectedAddress.fullName,
            phone: selectedAddress.phone,
            addressLine: selectedAddress.addressLine,
            city: selectedAddress.city,
            state: selectedAddress.state,
            pincode: selectedAddress.pincode,
        },
    });

    // Create OrderItem documents linked to this Order
    const orderItemsData = summary.items.map((item) => ({
        orderId: order._id,
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        size: item.size,
        imageKey: item.imageKey,
        quantity: item.quantity,
        originalPrice: item.originalPrice,
        price: item.price,
        status: "pending",
    }));

    await OrderItem.insertMany(orderItemsData);

    // Remove only ordered items from Cart
    const orderedCartItemIds = summary.items.map((item) => item.cartItemId);
    await CartItem.deleteMany({ _id: { $in: orderedCartItemIds } });

    return order;
};

//To generate image URLs for order items
const formatOrderItems = async (items) => {
    return Promise.all(
        items.map(async (item) => ({
            ...item,
            imageUrl: item.imageKey
                ? await getProductImageUrlService(item.imageKey)
                : "",
        }))
    );
};

//To fetch all orders of the logged-in user
export const getUserOrdersService = async (userId, search = "") => {
    const orders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();

    const orderIds = orders.map((order) => order._id);
    const allItems = await OrderItem.find({
        orderId: { $in: orderIds },
    }).lean();
    const formattedAllItems = await formatOrderItems(allItems);

    const itemsByOrderId = {};
    for (const item of formattedAllItems) {
        const key = item.orderId.toString();
        if (!itemsByOrderId[key]) itemsByOrderId[key] = [];
        itemsByOrderId[key].push(item);
    }

    let result = orders.map((order) => ({
        ...order,
        items: itemsByOrderId[order._id.toString()] || [],
    }));

    const trimmedSearch = search.trim().toLowerCase();
    if (trimmedSearch) {
        result = result.filter((order) => {
            const matchesOrderNumber = order.orderNumber
                .toLowerCase()
                .includes(trimmedSearch);
            const matchesProduct = order.items.some((item) =>
                item.name.toLowerCase().includes(trimmedSearch)
            );
            return matchesOrderNumber || matchesProduct;
        });
    }

    return result;
};

//To fetch a particular order belonging to the logged-in user
export const getUserOrderDetailsService = async (userId, orderId) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID");
    }

    const order = await Order.findOne({ _id: orderId, userId }).lean();
    if (!order) {
        throw new Error("Order not found");
    }

    const items = await OrderItem.find({ orderId: order._id }).lean();
    const formattedItems = await formatOrderItems(items);

    return {
        ...order,
        items: formattedItems,
    };
};

//To recalculate the order Totals after cancel a product
const recalculateOrderTotals = (order, activeItems, cancelReason = "") => {
    if (activeItems.length === 0) {
        order.status = "cancelled";
        order.cancelledAt = new Date();
        order.cancellationReason = cancelReason.trim();
        order.subtotal = 0;
        order.discount = 0;
        order.taxAmount = 0;
        order.shippingFee = 0;
        order.total = 0;
        return;
    }

    let newSubtotal = 0;
    let newDiscount = 0;
    for (const activeItem of activeItems) {
        const origPrice = activeItem.originalPrice ?? activeItem.price;
        newSubtotal += origPrice * activeItem.quantity;
        newDiscount += Math.max(
            0,
            (origPrice - activeItem.price) * activeItem.quantity
        );
    }

    const discountedSubtotal = newSubtotal - newDiscount;
    const newShipping =
        discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const newTax = Math.round(discountedSubtotal * 0.18);

    order.subtotal = newSubtotal;
    order.discount = newDiscount;
    order.taxAmount = newTax;
    order.shippingFee = newShipping;
    order.total = discountedSubtotal + newShipping + newTax;
};

//cancel the complete order
export const cancelOrderService = async (
    userId,
    orderId,
    reason = "",
    selectedItems = []
) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID");
    }

    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
        throw new Error("Order not found");
    }

    if (!["pending", "processing"].includes(order.status)) {
        throw new Error("Only pending or processing orders can be cancelled");
    }

    const items = await OrderItem.find({ orderId: order._id });
    const hasSelection =
        Array.isArray(selectedItems) && selectedItems.length > 0;
    const reasonMap = new Map(
        hasSelection
            ? selectedItems.map((entry) => [
                String(entry.itemId),
                entry.reason || "",
            ])
            : []
    );

    for (const item of items) {
        const shouldCancel = hasSelection
            ? reasonMap.has(String(item._id))
            : true;
        if (item.status !== "cancelled" && shouldCancel) {
            await Variant.findByIdAndUpdate(item.variantId, {
                $inc: { stock: item.quantity },
            });
            item.status = "cancelled";
            item.cancellationReason = (
                hasSelection ? reasonMap.get(String(item._id)) : reason
            ).trim();
            item.cancelledAt = new Date();
            await item.save();
        }
    }

    const previousTotal = order.total;
    const activeItems = items.filter((item) => item.status !== "cancelled");
    recalculateOrderTotals(order, activeItems, reason);

    // Direct wallet refund if the order was already paid
    const refundAmount = Math.max(0, previousTotal - order.total);
    if (order.paymentStatus === "paid" && refundAmount > 0) {
        await creditWalletService(
            userId,
            refundAmount,
            `Refund for cancelled order #${order.orderNumber}`,
            order._id
        );
        if (order.status === "cancelled") {
            order.paymentStatus = "refunded";
        }
    }

    // // Restore coupon usage count if the entire order is cancelled
    // if (order.status === "cancelled" && order.couponId) {
    //     await Coupon.findOneAndUpdate(
    //         { _id: order.couponId, usedCount: { $gt: 0 } },
    //         { $inc: { usedCount: -1 } }
    //     )
    // }
    await order.save();

    return getUserOrderDetailsService(userId, orderId);
};

//cancel a particular product from an order
export const cancelOrderItemService = async (
    userId,
    orderId,
    orderItemId,
    reason = ""
) => {
    if (
        !mongoose.Types.ObjectId.isValid(orderId) ||
        !mongoose.Types.ObjectId.isValid(orderItemId)
    ) {
        throw new Error("Invalid order or item ID");
    }

    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
        throw new Error("Order not found");
    }

    if (!["pending", "processing"].includes(order.status)) {
        throw new Error(
            "Items can only be cancelled while order is pending or processing"
        );
    }

    const item = await OrderItem.findOne({
        _id: orderItemId,
        orderId: order._id,
    });
    if (!item) {
        throw new Error("Order item not found");
    }

    if (item.status === "cancelled") {
        throw new Error("This item is already cancelled");
    }

    await Variant.findByIdAndUpdate(item.variantId, {
        $inc: { stock: item.quantity },
    });

    item.status = "cancelled";
    item.cancellationReason = reason.trim();
    item.cancelledAt = new Date();
    await item.save();

    const previousTotal = order.total;
    const allItems = await OrderItem.find({ orderId: order._id });
    const activeItems = allItems.filter(
        (orderItem) => orderItem.status !== "cancelled"
    );
    recalculateOrderTotals(order, activeItems, reason);

    // Direct wallet refund for the cancelled item if the order was already paid
    const refundAmount = Math.max(0, previousTotal - order.total);
    if (order.paymentStatus === "paid" && refundAmount > 0) {
        await creditWalletService(
            userId,
            refundAmount,
            `Refund for cancelled item (${item.name}) in order #${order.orderNumber}`,
            order._id
        );
        if (order.status === "cancelled") {
            order.paymentStatus = "refunded";
        }
    }

    // // Restore coupon usage count if all items in the order are now cancelled
    // if (order.status === "cancelled" && order.couponId) {
    //     await Coupon.findOneAndUpdate(
    //         { _id: order.couponId, usedCount: { $gt: 0 } },
    //         { $inc: { usedCount: -1 } }
    //     )
    // }
    await order.save();
    return getUserOrderDetailsService(userId, orderId);
};

//Return for the complete order
export const returnOrderService = async (
    userId,
    orderId,
    reason = "",
    selectedItems = []
) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID");
    }

    const hasSelection =
        Array.isArray(selectedItems) && selectedItems.length > 0;
    if (hasSelection) {
        const missingReason = selectedItems.some(
            (entry) => !entry.reason || !entry.reason.trim()
        );
        if (missingReason) {
            throw new Error(
                "Return reason is required for all selected products"
            );
        }
    } else if (!reason || !reason.trim()) {
        throw new Error("Return reason is required");
    }

    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
        throw new Error("Order not found");
    }

    if (order.status !== "delivered") {
        throw new Error("Only delivered orders can be returned");
    }

    const RETURN_WINDOW_DAYS = 2;
    if (order.deliveredAt) {
        const diffDays =
            (Date.now() - new Date(order.deliveredAt).getTime()) /
            (1000 * 60 * 60 * 24);
        if (diffDays > RETURN_WINDOW_DAYS) {
            throw new Error(
                `Return window of ${RETURN_WINDOW_DAYS} days has expired`
            );
        }
    }

    const items = await OrderItem.find({ orderId: order._id });
    const reasonMap = new Map(
        hasSelection
            ? selectedItems.map((entry) => [
                String(entry.itemId),
                entry.reason.trim(),
            ])
            : []
    );

    for (const item of items) {
        const shouldReturn = hasSelection
            ? reasonMap.has(String(item._id))
            : true;
        if (
            item.status !== "cancelled" &&
            item.status !== "return requested" &&
            item.status !== "returned" &&
            shouldReturn
        ) {
            item.status = "return requested";
            item.returnReason = hasSelection
                ? reasonMap.get(String(item._id))
                : reason.trim();
            item.returnedAt = new Date();
            await item.save();
        }
    }

    const hasReturnRequest = items.some(
        (item) => item.status === "return requested"
    );
    if (hasReturnRequest) {
        order.status = "return requested";
        order.returnReason = hasSelection
            ? selectedItems[0].reason.trim()
            : reason.trim();
        await order.save();
    }
    return getUserOrderDetailsService(userId, orderId);
};

// To create a Razorpay order before opening the payment popup
export const createRazorpayOrderService = async (
    userId,
    addressId,
    cartItemIds = [],
    couponCode = ""
) => {
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
        throw new Error("Please select a valid delivery address");
    }

    const user = await User.findById(userId)
        .select("addresses name email phone")
        .lean();
    if (!user) {
        throw new Error("User not found");
    }

    const selectedAddress = user.addresses.find(
        (address) => address._id.toString() === addressId
    );
    if (!selectedAddress) {
        throw new Error("Selected address not found");
    }

    const cartItems = await getSelectedCartItems(userId, cartItemIds);
    const summary = await calculateOrderSummary(cartItems, couponCode);

    if (summary.total <= 0) {
        throw new Error("Invalid order amount");
    }

    const razorpayOrder = await razorpayInstance.orders.create({
        amount: Math.round(summary.total * 100), // Razorpay uses paise (1 INR = 100 paise)
        currency: "INR",
        receipt: `rcpt_${Date.now()}`,
    });

    return {
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        customer: {
            name: selectedAddress.fullName || user.name || "",
            email: user.email || "",
            phone: selectedAddress.phone || user.phone || "",
        },
    };
};

// To verify Razorpay signature and place the paid order in DB
export const verifyRazorpayPaymentService = async (userId, payload) => {
    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        addressId,
        cartItemIds = [],
        couponCode = "",
    } = payload;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        throw new Error("Missing payment verification details");
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest("hex");

    if (expectedSignature !== razorpay_signature) {
        throw new Error("Payment verification failed. Invalid signature");
    }

    const order = await placeOrderService(
        userId,
        addressId,
        cartItemIds,
        {
            paymentMethod: "RAZORPAY",
            paymentStatus: "paid",
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            razorpaySignature: razorpay_signature,
        },
        couponCode
    );

    return order;
};
// To place an order using Yumera Wallet balance
export const placeWalletOrderService = async (
    userId,
    addressId,
    cartItemIds = [],
    couponCode = ""
) => {
    const cartItems = await getSelectedCartItems(userId, cartItemIds);
    const summary = await calculateOrderSummary(cartItems, couponCode);

    const wallet = await getOrCreateWallet(userId);
    if (wallet.balance < summary.total) {
        throw new Error(
            `Insufficient wallet balance. Available balance is ₹${wallet.balance}`
        );
    }

    const order = await placeOrderService(
        userId,
        addressId,
        cartItemIds,
        {
            paymentMethod: "WALLET",
            paymentStatus: "paid",
        },
        couponCode
    );

    await debitWalletService(
        userId,
        summary.total,
        `Payment for order #${order.orderNumber}`,
        order._id
    );

    return order;
};
