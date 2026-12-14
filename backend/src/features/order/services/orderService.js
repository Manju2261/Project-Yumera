import mongoose from "mongoose"
import Order from "../models/Order.js"
import OrderItem from "../models/OrderItem.js"
import Cart from "../../cart/models/Cart.js"
import CartItem from "../../cart/models/CartItem.js"
import Variant from "../../product/models/Variant.js"
import User from "../../authentication/models/User.js"
import { getProductImageUrlService } from "../../product/services/productS3Service.js"

const FREE_SHIPPING_THRESHOLD = 1499
const SHIPPING_FEE = 99

//To generate a unique order number for every order
const generateOrderNumber = () => {
    const year = new Date().getFullYear()
    const randomPart = Math.floor(1000 + Math.random() * 9000)
    return `ORD-${year}-${randomPart}`
}

//To fetch the user's selected cart items for checkout
const getSelectedCartItems = async (userId, cartItemIds = []) => {
    const cart = await Cart.findOne({ userId })
    if (!cart) {
        throw new Error("Your cart is empty")
    }

    const query = { cartId: cart._id }
    if (Array.isArray(cartItemIds) && cartItemIds.length > 0) {
        query._id = { $in: cartItemIds }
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
        .lean()

    if (cartItems.length === 0) {
        throw new Error("No items selected for checkout")
    }

    return cartItems
}

//To validate product availability and stock, subtotal, discount, shipping fee, tax and final total
const calculateOrderSummary = async (cartItems) => {
    let subtotal = 0
    let discount = 0

    const preparedItems = await Promise.all(
        cartItems.map(async (item) => {
            const product = item.productId
            const variant = item.variantId

            const isAvailable = Boolean(
                product &&
                product.isActive &&
                product.subcategoryId?.isActive &&
                product.subcategoryId?.categoryId?.isActive &&
                variant
            )

            if (!isAvailable) {
                throw new Error(`${product?.name || "A product"} is currently unavailable`)
            }

            if (variant.stock < item.quantity) {
                throw new Error(`Only ${variant.stock} left in stock for ${product.name}`)
            }

            const unitPrice = variant.price ?? product.discountPrice ?? product.price ?? 0
            const originalPrice = variant.originalPrice ?? product.price ?? unitPrice
            const itemOriginalTotal = originalPrice * item.quantity
            const itemTotal = unitPrice * item.quantity
            const itemDiscount = Math.max(0, (originalPrice - unitPrice) * item.quantity)

            subtotal += itemOriginalTotal
            discount += itemDiscount

            const imageKey = product.images?.[0] || ""
            const imageUrl = imageKey ? await getProductImageUrlService(imageKey) : ""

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
            }
        })
    )

    const discountedSubtotal = subtotal - discount
    const shippingFee = discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE
    const taxAmount = Math.round(discountedSubtotal * 0.18)
    const total = discountedSubtotal + shippingFee + taxAmount

    return {
        items: preparedItems,
        subtotal,
        discount,
        shippingFee,
        taxAmount,
        total,
    }
}

//To fetch Checkout summary before placing the order
export const getCheckoutSummaryService = async (userId, cartItemIds = []) => {
    const user = await User.findById(userId).select("addresses").lean()
    if (!user) {
        throw new Error("User not found")
    }

    const cartItems = await getSelectedCartItems(userId, cartItemIds)
    const summary = await calculateOrderSummary(cartItems)

    return {
        addresses: user.addresses || [],
        ...summary,
    }
}

//To validate the delivery Summary
export const placeOrderService = async (userId, addressId, cartItemIds = []) => {
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
        throw new Error("Please select a valid delivery address")
    }

    const user = await User.findById(userId).select("addresses").lean()
    if (!user) {
        throw new Error("User not found")
    }

    const selectedAddress = user.addresses.find(
        (address) => address._id.toString() === addressId
    )
    if (!selectedAddress) {
        throw new Error("Selected address not found")
    }

    const cartItems = await getSelectedCartItems(userId, cartItemIds)
    const summary = await calculateOrderSummary(cartItems)

    // Reduce stock for each ordered variant
    for (const item of summary.items) {
        const updatedVariant = await Variant.findOneAndUpdate(
            { _id: item.variantId, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true }
        )

        if (!updatedVariant) {
            throw new Error(`Insufficient stock for ${item.name}`)
        }
    }
    //Create the order
    const order = await Order.create({
        orderNumber: generateOrderNumber(),
        userId,
        addressId: selectedAddress._id,
        subtotal: summary.subtotal,
        discount: summary.discount,
        shippingFee: summary.shippingFee,
        taxAmount: summary.taxAmount,
        total: summary.total,
        paymentMethod: "COD",
        paymentStatus: "pending",
        status: "pending",
        shippingAddress: {
            fullName: selectedAddress.fullName,
            phone: selectedAddress.phone,
            addressLine: selectedAddress.addressLine,
            city: selectedAddress.city,
            state: selectedAddress.state,
            pincode: selectedAddress.pincode,
        },
    })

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
    }))

    await OrderItem.insertMany(orderItemsData)

    // Remove only ordered items from Cart
    const orderedCartItemIds = summary.items.map((item) => item.cartItemId)
    await CartItem.deleteMany({ _id: { $in: orderedCartItemIds } })

    return order
}

//To generate image URLs for order items
const formatOrderItems = async (items) => {
    return Promise.all(
        items.map(async (item) => ({
            ...item,
            imageUrl: item.imageKey ? await getProductImageUrlService(item.imageKey) : "",
        }))
    )
}

//To fetch all orders of the logged-in user
export const getUserOrdersService = async (userId, search = "") => {
    const orders = await Order.find({ userId })
        .sort({ createdAt: -1 })
        .lean()

    const orderIds = orders.map((order) => order._id)
    const allItems = await OrderItem.find({ orderId: { $in: orderIds } }).lean()
    const formattedAllItems = await formatOrderItems(allItems)

    const itemsByOrderId = {}
    for (const item of formattedAllItems) {
        const key = item.orderId.toString()
        if (!itemsByOrderId[key]) itemsByOrderId[key] = []
        itemsByOrderId[key].push(item)
    }

    let result = orders.map((order) => ({
        ...order,
        items: itemsByOrderId[order._id.toString()] || [],
    }))

    const trimmedSearch = search.trim().toLowerCase()
    if (trimmedSearch) {
        result = result.filter((order) => {
            const matchesOrderNumber = order.orderNumber.toLowerCase().includes(trimmedSearch)
            const matchesProduct = order.items.some((item) =>
                item.name.toLowerCase().includes(trimmedSearch)
            )
            return matchesOrderNumber || matchesProduct
        })
    }

    return result
}

//To fetch a particular order belonging to the logged-in user
export const getUserOrderDetailsService = async (userId, orderId) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID")
    }

    const order = await Order.findOne({ _id: orderId, userId }).lean()
    if (!order) {
        throw new Error("Order not found")
    }

    const items = await OrderItem.find({ orderId: order._id }).lean()
    const formattedItems = await formatOrderItems(items)

    return {
        ...order,
        items: formattedItems,
    }
}

//To recalculate the order Totals
const recalculateOrderTotals = (order, activeItems, cancelReason = "") => {
    if (activeItems.length === 0) {
        order.status = "cancelled"
        order.cancelledAt = new Date()
        order.cancellationReason = cancelReason.trim()
        order.subtotal = 0
        order.discount = 0
        order.taxAmount = 0
        order.shippingFee = 0
        order.total = 0
        return
    }

    let newSubtotal = 0
    let newDiscount = 0
    for (const activeItem of activeItems) {
        const origPrice = activeItem.originalPrice ?? activeItem.price
        newSubtotal += origPrice * activeItem.quantity
        newDiscount += Math.max(0, (origPrice - activeItem.price) * activeItem.quantity)
    }

    const discountedSubtotal = newSubtotal - newDiscount
    const newShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE
    const newTax = Math.round(discountedSubtotal * 0.18)

    order.subtotal = newSubtotal
    order.discount = newDiscount
    order.taxAmount = newTax
    order.shippingFee = newShipping
    order.total = discountedSubtotal + newShipping + newTax
}

//cancel the complete order 
export const cancelOrderService = async (userId, orderId, reason = "", selectedItems = []) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID")
    }

    const order = await Order.findOne({ _id: orderId, userId })
    if (!order) {
        throw new Error("Order not found")
    }

    if (!["pending", "processing"].includes(order.status)) {
        throw new Error("Only pending or processing orders can be cancelled")
    }

    const items = await OrderItem.find({ orderId: order._id })
    const hasSelection = Array.isArray(selectedItems) && selectedItems.length > 0
    const reasonMap = new Map(
        hasSelection
            ? selectedItems.map((entry) => [String(entry.itemId), entry.reason || ""])
            : []
    )

    for (const item of items) {
        const shouldCancel = hasSelection ? reasonMap.has(String(item._id)) : true
        if (item.status !== "cancelled" && shouldCancel) {
            await Variant.findByIdAndUpdate(item.variantId, {
                $inc: { stock: item.quantity },
            })
            item.status = "cancelled"
            item.cancellationReason = (hasSelection ? reasonMap.get(String(item._id)) : reason).trim()
            item.cancelledAt = new Date()
            await item.save()
        }
    }

    const activeItems = items.filter((item) => item.status !== "cancelled")
    recalculateOrderTotals(order, activeItems, reason)
    await order.save()

    return getUserOrderDetailsService(userId, orderId)
}

//cancel a particular product from an order
export const cancelOrderItemService = async (userId, orderId, orderItemId, reason = "") => {
    if (!mongoose.Types.ObjectId.isValid(orderId) || !mongoose.Types.ObjectId.isValid(orderItemId)) {
        throw new Error("Invalid order or item ID")
    }

    const order = await Order.findOne({ _id: orderId, userId })
    if (!order) {
        throw new Error("Order not found")
    }

    if (!["pending", "processing"].includes(order.status)) {
        throw new Error("Items can only be cancelled while order is pending or processing")
    }

    const item = await OrderItem.findOne({ _id: orderItemId, orderId: order._id })
    if (!item) {
        throw new Error("Order item not found")
    }

    if (item.status === "cancelled") {
        throw new Error("This item is already cancelled")
    }

    await Variant.findByIdAndUpdate(item.variantId, {
        $inc: { stock: item.quantity },
    })

    item.status = "cancelled"
    item.cancellationReason = reason.trim()
    item.cancelledAt = new Date()
    await item.save()

    const allItems = await OrderItem.find({ orderId: order._id })
    const activeItems = allItems.filter((orderItem) => orderItem.status !== "cancelled")
    recalculateOrderTotals(order, activeItems, reason)

    await order.save()
    return getUserOrderDetailsService(userId, orderId)
}

//Return for the complete order
export const returnOrderService = async (userId, orderId, reason = "", selectedItems = []) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID")
    }

    const hasSelection = Array.isArray(selectedItems) && selectedItems.length > 0
    if (hasSelection) {
        const missingReason = selectedItems.some((entry) => !entry.reason || !entry.reason.trim())
        if (missingReason) {
            throw new Error("Return reason is required for all selected products")
        }
    } else if (!reason || !reason.trim()) {
        throw new Error("Return reason is required")
    }

    const order = await Order.findOne({ _id: orderId, userId })
    if (!order) {
        throw new Error("Order not found")
    }

    if (order.status !== "delivered") {
        throw new Error("Only delivered orders can be returned")
    }

    const items = await OrderItem.find({ orderId: order._id })
    const reasonMap = new Map(
        hasSelection
            ? selectedItems.map((entry) => [String(entry.itemId), entry.reason.trim()])
            : []
    )

    for (const item of items) {
        const shouldReturn = hasSelection ? reasonMap.has(String(item._id)) : true
        if (
            item.status !== "cancelled" &&
            item.status !== "return requested" &&
            item.status !== "returned" &&
            shouldReturn
        ) {
            item.status = "return requested"
            item.returnReason = hasSelection ? reasonMap.get(String(item._id)) : reason.trim()
            item.returnedAt = new Date()
            await item.save()
        }
    }

    const remainingDelivered = items.filter(
        (item) =>
            item.status !== "cancelled" &&
            item.status !== "return requested" &&
            item.status !== "returned"
    )
    if (remainingDelivered.length === 0) {
        order.status = "return requested"
        order.returnReason = hasSelection
            ? selectedItems[0].reason.trim()
            : reason.trim()
        await order.save()
    }
    return getUserOrderDetailsService(userId, orderId)
}