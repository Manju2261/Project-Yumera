import mongoose from "mongoose";
import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import Variant from "../../product/models/Variant.js";
import { getProductImageUrlService } from "../../product/services/productS3Service.js";
import { creditWalletService } from "../../wallet/services/walletService.js";

//--------------------------------------------------------------
// Orders List (Search, Filter, Sort, Pagination)

export const adminGetOrdersService = async ({
    page = 1,
    limit = 6,
    search = "",
    status = "",
    sort = "newest",
}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.max(1, Number(limit) || 6);
    //Sort
    const query = {};
    if (status && status !== "all") {
        query.status = status;
    }

    let sortOption = { createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };
    if (sort === "amount_high") sortOption = { total: -1 };
    if (sort === "amount_low") sortOption = { total: 1 };
    //Fetch
    const allOrders = await Order.find(query)
        .populate("userId", "name email phone")
        .sort(sortOption)
        .lean();
    //Search
    const trimmedSearch = search.trim().toLowerCase();
    const filteredOrders = trimmedSearch
        ? allOrders.filter((order) => {
              const matchesOrderNo = order.orderNumber
                  .toLowerCase()
                  .includes(trimmedSearch);
              const matchesName = (order.userId?.name || "")
                  .toLowerCase()
                  .includes(trimmedSearch);
              const matchesEmail = (order.userId?.email || "")
                  .toLowerCase()
                  .includes(trimmedSearch);
              return matchesOrderNo || matchesName || matchesEmail;
          })
        : allOrders;

    const totalOrders = filteredOrders.length;
    const totalPages = Math.max(1, Math.ceil(totalOrders / perPage));
    const startIndex = (currentPage - 1) * perPage;
    const paginatedOrders = filteredOrders.slice(
        startIndex,
        startIndex + perPage
    );

    return {
        orders: paginatedOrders,
        totalOrders,
        totalPages,
        currentPage,
    };
};
//------------------------------------------------------------------------
// 2. Get Order Details

export const adminGetOrderDetailsService = async (orderId) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID");
    }

    const order = await Order.findById(orderId)
        .populate("userId", "name email phone")
        .lean();

    if (!order) {
        throw new Error("Order not found");
    }

    const items = await OrderItem.find({ orderId: order._id }).lean();
    const formattedItems = await Promise.all(
        items.map(async (item) => ({
            ...item,
            imageUrl: item.imageKey
                ? await getProductImageUrlService(item.imageKey)
                : "",
        }))
    );

    return {
        ...order,
        items: formattedItems,
    };
};

const ALLOWED_STATUS_TRANSITIONS = {
    pending: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["out for delivery", "cancelled"],
    "out for delivery": ["delivered", "cancelled"],
    delivered: [],
    cancelled: [],
    "return requested": ["return approved", "return rejected"],
    "return approved": ["picked up"],
    "return rejected": [],
    "picked up": ["refund processing"],
    "refund processing": ["refunded"],
    refunded: [],
    returned: [],
};
//------------------------------------------------------------------------------------
// 3. Update Order Status

export const adminUpdateOrderStatusService = async (
    orderId,
    newStatus,
    reason = ""
) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID");
    }

    const allowedStatuses = [
        "pending",
        "processing",
        "shipped",
        "out for delivery",
        "delivered",
        "cancelled",
        "return approved",
        "return rejected",
        "picked up",
        "refund processing",
        "refunded",
        "returned",
    ];
    if (!allowedStatuses.includes(newStatus)) {
        throw new Error("Invalid order status");
    }

    const order = await Order.findById(orderId);
    if (!order) {
        throw new Error("Order not found");
    }

    const items = await OrderItem.find({ orderId: order._id });
    const hasReturnRequestedItem = items.some(
        (item) => item.status === "return requested"
    );

    const nextOptions =
        order.status === "delivered" && hasReturnRequestedItem
            ? ["return approved", "return rejected"]
            : ALLOWED_STATUS_TRANSITIONS[order.status] || [];

    if (nextOptions.length === 0) {
        throw new Error(`Cannot change status of a ${order.status} order`);
    }

    if (!nextOptions.includes(newStatus)) {
        throw new Error(
            `Cannot change status directly from "${order.status}" to "${newStatus}"`
        );
    }

    const trimmedReason = String(reason || "").trim();
    if (newStatus === "cancelled" && !trimmedReason) {
        throw new Error("Cancellation reason is required");
    }
    if (newStatus === "return rejected" && !trimmedReason) {
        throw new Error("Return rejection reason is required");
    }

    const RETURN_FLOW_STATUSES = [
        "return requested",
        "return approved",
        "picked up",
        "refund processing",
    ];

    if (newStatus === "cancelled") {
        for (const item of items) {
            if (item.status !== "cancelled") {
                await Variant.findByIdAndUpdate(item.variantId, {
                    $inc: { stock: item.quantity },
                });
                item.status = "cancelled";
                item.cancelledAt = new Date();
                await item.save();
            }
        }
        order.cancelledAt = new Date();
        order.cancellationReason = trimmedReason;
        if (order.paymentStatus === "paid" && order.total > 0) {
            await creditWalletService(
                order.userId,
                order.total,
                `Refund for order #${order.orderNumber} cancelled by admin`,
                order._id
            );
            order.paymentStatus = "refunded";
        }
    } else if (newStatus === "return rejected") {
        for (const item of items) {
            if (item.status === "return requested") {
                item.status = "return rejected";
                await item.save();
            }
        }
        order.returnRejectionReason = trimmedReason;
    } else if (newStatus === "refunded" || newStatus === "returned") {
        let returnedItemsSubtotal = 0;
        let hasRemainingDelivered = false;

        for (const item of items) {
            if (RETURN_FLOW_STATUSES.includes(item.status)) {
                await Variant.findByIdAndUpdate(item.variantId, {
                    $inc: { stock: item.quantity },
                });
                item.status = newStatus;
                item.returnedAt = new Date();
                await item.save();
                returnedItemsSubtotal += item.price * item.quantity;
            } else if (item.status === "delivered") {
                hasRemainingDelivered = true;
            }
        }

        const refundAmount = hasRemainingDelivered
            ? Math.round(returnedItemsSubtotal * 1.18)
            : order.total;

        if (order.paymentStatus === "paid" && refundAmount > 0) {
            await creditWalletService(
                order.userId,
                refundAmount,
                `Refund for returned order #${order.orderNumber}`,
                order._id
            );
        }

        if (!hasRemainingDelivered) {
            order.paymentStatus = "refunded";
        }
    } else if (
        ["return approved", "picked up", "refund processing"].includes(
            newStatus
        )
    ) {
        for (const item of items) {
            if (RETURN_FLOW_STATUSES.includes(item.status)) {
                item.status = newStatus;
                await item.save();
            }
        }
    } else {
        for (const item of items) {
            if (item.status !== "cancelled") {
                item.status =
                    newStatus === "out for delivery" ? "shipped" : newStatus;
                if (newStatus === "shipped") item.shippedAt = new Date();
                if (newStatus === "delivered") item.deliveredAt = new Date();
                await item.save();
            }
        }
    }

    if (newStatus === "shipped") order.shippedAt = new Date();
    if (newStatus === "delivered") {
        order.deliveredAt = new Date();
        order.completedAt = new Date();
        if (order.paymentMethod === "COD") {
            order.paymentStatus = "paid";
        }
    }

    order.status = newStatus;
    await order.save();

    return adminGetOrderDetailsService(orderId);
};
