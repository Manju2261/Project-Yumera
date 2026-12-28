import {
    adminGetOrdersService,
    adminGetOrderDetailsService,
    adminUpdateOrderStatusService,
} from "../services/adminOrderService.js";
import HttpStatus from "../../../utils/httpStatus.js";
//--------------------------------------------------------------------------------
// 1. Get Order (Search, Filter, Sort, Pagination)

export const adminGetOrdersController = async (req, res) => {
    try {
        const { page, limit, search, status, sort } = req.query;
        const result = await adminGetOrdersService({
            page,
            limit,
            search,
            status,
            sort,
        });

        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || "Failed to fetch orders",
        });
    }
};
//-----------------------------------------------------------
// 2. Get Order Details

export const adminGetOrderDetailsController = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await adminGetOrderDetailsService(orderId);

        return res.status(HttpStatus.OK).json({
            success: true,
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to fetch order details",
        });
    }
};
//-----------------------------------------------------------------------
// 3. Order Status Update

export const adminUpdateOrderStatusController = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status, reason } = req.body;
        const updatedOrder = await adminUpdateOrderStatusService(
            orderId,
            status,
            reason
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Order status updated successfully",
            order: updatedOrder,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to update order status",
        });
    }
};
