import {
    getAvailableCouponsService,
    validateAndCalculateCouponService,
    adminGetCouponsService,
    adminCreateCouponService,
    adminDeleteCouponService,
    adminToggleCouponService,
} from "../services/couponService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

// User: list available coupons
export const getAvailableCouponsController = async (req, res) => {
    try {
        const coupons = await getAvailableCouponsService();
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            coupons,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// User: apply/validate a coupon code
export const applyCouponController = async (req, res) => {
    try {
        const { code, orderAmount } = req.body;
        const amount = Number(orderAmount);

        if (!amount || amount <= 0) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: "Invalid order amount",
            });
        }

        const { coupon, couponDiscount } =
            await validateAndCalculateCouponService(code, amount);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: `Coupon ${coupon.code} applied! You saved ₹${couponDiscount}`,
            coupon: {
                _id: coupon._id,
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                couponDiscount,
            },
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Unable to apply coupon",
        });
    }
};

// Admin: list all coupons
export const adminGetCouponsController = async (req, res) => {
    try {
        const coupons = await adminGetCouponsService();
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            coupons,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Admin: create coupon
export const adminCreateCouponController = async (req, res) => {
    try {
        const coupon = await adminCreateCouponService(req.body);
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Coupon created successfully",
            coupon,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to create coupon",
        });
    }
};

// Admin: toggle active/inactive
export const adminToggleCouponController = async (req, res) => {
    try {
        const coupon = await adminToggleCouponService(req.params.couponId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: `Coupon ${coupon.isActive ? "activated" : "deactivated"} successfully`,
            coupon,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to update coupon",
        });
    }
};

// Admin: delete coupon
export const adminDeleteCouponController = async (req, res) => {
    try {
        await adminDeleteCouponService(req.params.couponId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Coupon deleted successfully",
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to delete coupon",
        });
    }
};
