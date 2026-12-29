import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";

// Discount calculate
export const calculateCouponDiscount = (coupon, orderAmount) => {
    let discount = 0;

    if (coupon.discountType === "percentage") {
        discount = Math.round((orderAmount * coupon.discountValue) / 100);
        if (coupon.maxDiscount > 0 && discount > coupon.maxDiscount) {
            discount = coupon.maxDiscount;
        }
    } else {
        discount = Math.round(coupon.discountValue);
    }

    // Discount should never make the final payable amount 0
    if (orderAmount > 1 && discount >= orderAmount) {
        discount = orderAmount - 1;
    } else if (discount > orderAmount) {
        discount = orderAmount;
    }

    return Math.max(0, discount);
};

// Validate a coupon code and return { coupon, couponDiscount }
export const validateAndCalculateCouponService = async (
    couponCode,
    orderAmount
) => {
    const cleanCode = String(couponCode || "")
        .trim()
        .toUpperCase();
    if (!cleanCode) {
        throw new Error("Please enter a coupon code");
    }

    const coupon = await Coupon.findOne({ code: cleanCode });
    if (!coupon) {
        throw new Error("Invalid coupon code");
    }

    if (!coupon.isActive) {
        throw new Error("This coupon is currently inactive");
    }

    if (new Date(coupon.expiryDate) < new Date()) {
        throw new Error("This coupon has expired");
    }

    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
        throw new Error("This coupon usage limit has been reached");
    }

    if (orderAmount < coupon.minOrderAmount) {
        throw new Error(
            `Minimum order amount of ₹${coupon.minOrderAmount} is required for this coupon`
        );
    }

    const couponDiscount = calculateCouponDiscount(coupon, orderAmount);

    return {
        coupon,
        couponDiscount,
    };
};

// User: Get avilable Coupon Service, non-expired coupons
export const getAvailableCouponsService = async () => {
    return Coupon.find({
        isActive: true,
        expiryDate: { $gte: new Date() },
    })
        .select(
            "code discountType discountValue minOrderAmount maxDiscount expiryDate"
        )
        .sort({ createdAt: -1 })
        .lean();
};

// Admin: Get Coupons Service
export const adminGetCouponsService = async () => {
    return Coupon.find().sort({ createdAt: -1 }).lean();
};

// Admin: create coupon with validations
export const adminCreateCouponService = async (data) => {
    const code = String(data.code || "")
        .trim()
        .toUpperCase();
    const discountType = data.discountType;
    const discountValue = Number(data.discountValue);
    const minOrderAmount = Number(data.minOrderAmount || 0);
    const maxDiscount = Number(data.maxDiscount || 0);
    const usageLimit = Number(data.usageLimit || 0);
    const expiryDate = data.expiryDate ? new Date(data.expiryDate) : null;

    if (!code || code.length < 3 || code.length > 20) {
        throw new Error("Coupon code must be between 3 and 20 characters");
    }
    if (!/^[A-Z0-9]+$/.test(code)) {
        throw new Error("Coupon code should contain only letters and numbers");
    }

    const existing = await Coupon.findOne({ code });
    if (existing) {
        throw new Error("A coupon with this code already exists");
    }

    if (!["percentage", "fixed"].includes(discountType)) {
        throw new Error("Discount type must be percentage or fixed");
    }
    if (!discountValue || discountValue <= 0) {
        throw new Error("Discount value must be greater than 0");
    }
    if (discountType === "percentage" && discountValue > 90) {
        throw new Error("Percentage discount cannot exceed 90%");
    }
    if (minOrderAmount < 0 || maxDiscount < 0 || usageLimit < 0) {
        throw new Error("Amounts and usage limit cannot be negative");
    }
    if (!expiryDate || Number.isNaN(expiryDate.getTime())) {
        throw new Error("Please select a valid expiry date");
    }
    if (expiryDate < new Date()) {
        throw new Error("Expiry date must be in the future");
    }

    return Coupon.create({
        code,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscount: discountType === "percentage" ? maxDiscount : 0,
        expiryDate,
        usageLimit,
        isActive: true,
    });
};

// Admin: delete coupon
export const adminDeleteCouponService = async (couponId) => {
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
        throw new Error("Invalid coupon ID");
    }

    const deleted = await Coupon.findByIdAndDelete(couponId);
    if (!deleted) {
        throw new Error("Coupon not found");
    }
    return deleted;
};

// Admin: toggle active status
export const adminToggleCouponService = async (couponId) => {
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
        throw new Error("Invalid coupon ID");
    }

    const coupon = await Coupon.findById(couponId);
    if (!coupon) {
        throw new Error("Coupon not found");
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();
    return coupon;
};
