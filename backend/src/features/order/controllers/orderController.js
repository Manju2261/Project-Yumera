import PDFDocument from "pdfkit"
import {
    getCheckoutSummaryService,
    placeOrderService,
    getUserOrdersService,
    getUserOrderDetailsService,
    cancelOrderService,
    cancelOrderItemService,
    returnOrderService,
} from "../services/orderService.js"
import HttpStatus from "../../../utils/httpStatus.js"
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js"

export const getCheckoutSummaryController = async (req, res) => {
    try {
        const rawIds = req.query.cartItemIds
        const cartItemIds = rawIds ? rawIds.split(",").filter(Boolean) : []

        const data = await getCheckoutSummaryService(req.user._id, cartItemIds)
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

export const placeOrderController = async (req, res) => {
    try {
        const { addressId, cartItemIds } = req.body
        const order = await placeOrderService(req.user._id, addressId, cartItemIds)

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Order placed successfully",
            order,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// User-ന്റെ Orders list ഉം Search-ഉം handle ചെയ്യുന്നു
export const getUserOrdersController = async (req, res) => {
    try {
        const search = req.query.search || ""
        const orders = await getUserOrdersService(req.user._id, search)

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            orders,
        })
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// ഒരു Order-ന്റെ മുഴുവൻ details അയക്കുന്നു
export const getUserOrderDetailsController = async (req, res) => {
    try {
        const order = await getUserOrderDetailsService(req.user._id, req.params.orderId)
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            order,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// മുഴുവൻ Order-ഉം Cancel ചെയ്യുന്നു
export const cancelOrderController = async (req, res) => {
    try {
        const { reason, items } = req.body
        const order = await cancelOrderService(req.user._id, req.params.orderId, reason, items)

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Order cancelled successfully",
            order,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// Order-ലെ ഒരു Product മാത്രം Cancel ചെയ്യുന്നു
export const cancelOrderItemController = async (req, res) => {
    try {
        const { reason } = req.body
        const order = await cancelOrderItemService(
            req.user._id,
            req.params.orderId,
            req.params.orderItemId,
            reason
        )

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Item cancelled successfully",
            order,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// Delivered ആയ Order Return ചെയ്യുന്നു
export const returnOrderController = async (req, res) => {
    try {
        const { reason, items } = req.body
        const order = await returnOrderService(req.user._id, req.params.orderId, reason, items)

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Return request submitted successfully",
            order,
        })
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}

// PDF Invoice ഉണ്ടാക്കി Download ചെയ്യാൻ അയക്കുന്നു
export const downloadInvoiceController = async (req, res) => {
    try {
        const order = await getUserOrderDetailsService(req.user._id, req.params.orderId)

        const doc = new PDFDocument({ margin: 50 })
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=invoice-${order.orderNumber}.pdf`
        )
        doc.pipe(res)

        doc.fontSize(22).text("YUMERA", { align: "center" })
        doc.fontSize(10).text("THE ESSENCE OF YOU — TAX INVOICE", { align: "center" })
        doc.moveDown()

        doc.fontSize(11).text(`Order ID: #${order.orderNumber}`)
        doc.text(`Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`)
        doc.text(`Payment Method: ${order.paymentMethod}`)
        doc.text(`Order Status: ${order.status.toUpperCase()}`)
        doc.moveDown()

        const addr = order.shippingAddress
        doc.fontSize(12).text("Shipping Address:", { underline: true })
        doc.fontSize(10).text(addr.fullName)
        doc.text(`${addr.addressLine}, ${addr.city}, ${addr.state} - ${addr.pincode}`)
        doc.text(`Phone: ${addr.phone}`)
        doc.moveDown()

        doc.fontSize(12).text("Order Items:", { underline: true })
        doc.moveDown(0.5)
        order.items.forEach((item, index) => {
            const lineTotal = item.price * item.quantity
            doc.fontSize(10).text(
                `${index + 1}. ${item.name} (${item.size}) x ${item.quantity} — Rs.${lineTotal} [${item.status.toUpperCase()}]`
            )
        })
        doc.moveDown()

        doc.fontSize(11).text(`Subtotal: Rs.${order.subtotal}`)
        if (order.discount > 0) {
            doc.text(`Discount: -Rs.${order.discount}`)
        }
        doc.text(`Shipping: ${order.shippingFee === 0 ? "FREE" : `Rs.${order.shippingFee}`}`)
        doc.fontSize(13).text(`Grand Total: Rs.${order.total}`)
        doc.moveDown(2)
        doc.fontSize(10).text("Thank you for shopping with YUMERA.", { align: "center" })

        doc.end()
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Unable to generate invoice",
        })
    }
}