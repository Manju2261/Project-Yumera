import express from "express"
import authMiddleware from "../../authentication/middleware/authMiddleware.js"
import {
    getCheckoutSummaryController,
    placeOrderController,
    getUserOrdersController,
    getUserOrderDetailsController,
    cancelOrderController,
    cancelOrderItemController,
    returnOrderController,
    downloadInvoiceController,
} from "../controllers/orderController.js"

const router = express.Router()

router
    .get("/checkout-summary", authMiddleware, getCheckoutSummaryController)
    .post("/place", authMiddleware, placeOrderController)
    .get("/", authMiddleware, getUserOrdersController)
    .get("/:orderId", authMiddleware, getUserOrderDetailsController)
    .get("/:orderId/invoice", authMiddleware, downloadInvoiceController)
    .patch("/:orderId/cancel", authMiddleware, cancelOrderController)
    .patch("/:orderId/items/:orderItemId/cancel", authMiddleware, cancelOrderItemController)
    .patch("/:orderId/return", authMiddleware, returnOrderController)

export default router