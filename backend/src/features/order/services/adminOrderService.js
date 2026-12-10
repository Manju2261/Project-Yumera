import mongoose from "mongoose"
import Order from "../models/Order.js"
import OrderItem from "../models/OrderItem.js"
import Variant from "../../product/models/Variant.js"
import { getProductImageUrlService } from "../../product/services/productS3Service.js"

// 1. Admin Orders List (Search, Filter, Sort, Pagination)
export const adminGetOrdersService = async ({
    page = 1,
    limit = 8,
    search = "",
    status = "",
    sort = "newest",
}) => {
    const currentPage = Math.max(1, Number(page) || 1)
    const perPage = Math.max(1, Number(limit) || 8)

    const query = {}
    if (status && status !== "all") {
        query.status = status
    }

    let sortOption = { createdAt: -1 }
    if (sort === "oldest") sortOption = { createdAt: 1 }
    if (sort === "amount_high") sortOption = { total: -1 }
    if (sort === "amount_low") sortOption = { total: 1 }

    const allOrders = await Order.find(query)
        .populate("userId", "name email phone")
        .sort(sortOption)
        .lean()

    const trimmedSearch = search.trim().toLowerCase()
    const filteredOrders = trimmedSearch
        ? allOrders.filter((order) => {
            const matchesOrderNo = order.orderNumber.toLowerCase().includes(trimmedSearch)
            const matchesName = (order.userId?.name || "").toLowerCase().includes(trimmedSearch)
            const matchesEmail = (order.userId?.email || "").toLowerCase().includes(trimmedSearch)
            return matchesOrderNo || matchesName || matchesEmail
        })
        : allOrders

    const totalOrders = filteredOrders.length
    const totalPages = Math.max(1, Math.ceil(totalOrders / perPage))
    const startIndex = (currentPage - 1) * perPage
    const paginatedOrders = filteredOrders.slice(startIndex, startIndex + perPage)

    return {
        orders: paginatedOrders,
        totalOrders,
        totalPages,
        currentPage,
    }
}

// 2. ഒരു Order-ന്റെ മുഴുവൻ Details (Admin View)
export const adminGetOrderDetailsService = async (orderId) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID")
    }

    const order = await Order.findById(orderId)
        .populate("userId", "name email phone")
        .lean()

    if (!order) {
        throw new Error("Order not found")
    }

    const items = await OrderItem.find({ orderId: order._id }).lean()
    const formattedItems = await Promise.all(
        items.map(async (item) => ({
            ...item,
            imageUrl: item.imageKey ? await getProductImageUrlService(item.imageKey) : "",
        }))
    )

    return {
        ...order,
        items: formattedItems,
    }
}

// 3. Order Status മാറ്റാൻ (Pending -> Shipped -> Out for Delivery -> Delivered / Cancelled)
export const adminUpdateOrderStatusService = async (orderId, newStatus) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID")
    }

    const allowedStatuses = ["pending", "processing", "shipped", "out for delivery", "delivered", "cancelled"]
    if (!allowedStatuses.includes(newStatus)) {
        throw new Error("Invalid order status")
    }

    const order = await Order.findById(orderId)
    if (!order) {
        throw new Error("Order not found")
    }

    if (order.status === "cancelled" || order.status === "returned") {
        throw new Error(`Cannot change status of a ${order.status} order`)
    }

    const items = await OrderItem.find({ orderId: order._id })

    if (newStatus === "cancelled") {
        for (const item of items) {
            if (item.status !== "cancelled") {
                await Variant.findByIdAndUpdate(item.variantId, {
                    $inc: { stock: item.quantity },
                })
                item.status = "cancelled"
                item.cancelledAt = new Date()
                await item.save()
            }
        }
        order.cancelledAt = new Date()
    } else {
        for (const item of items) {
            if (item.status !== "cancelled") {
                item.status = newStatus === "out for delivery" ? "shipped" : newStatus
                if (newStatus === "shipped") item.shippedAt = new Date()
                if (newStatus === "delivered") item.deliveredAt = new Date()
                await item.save()
            }
        }
    }

    if (newStatus === "shipped") order.shippedAt = new Date()
    if (newStatus === "delivered") {
        order.deliveredAt = new Date()
        order.completedAt = new Date()
        if (order.paymentMethod === "COD") {
            order.paymentStatus = "paid"
        }
    }

    order.status = newStatus
    await order.save()

    return adminGetOrderDetailsService(orderId)
}