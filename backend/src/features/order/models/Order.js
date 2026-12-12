import mongoose from "mongoose"

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            unique: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        addressId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },
        subtotal: {
            type: Number,
            required: true,
        },
        discount: {
            type: Number,
            default: 0,
        },
        shippingFee: {
            type: Number,
            default: 0,
        },
        taxAmount: {
            type: Number,
            default: 0,
        },
        couponId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },
        couponCode: {
            type: String,
            default: "",
        },
        total: {
            type: Number,
            required: true,
        },
        paymentMethod: {
            type: String,
            enum: ["COD"],
            default: "COD",
        },
        status: {
            type: String,
            enum: [
                "pending",
                "processing",
                "shipped",
                "out for delivery",
                "delivered",
                "cancelled",
                "return requested",
                "return approved",
                "return rejected",
                "picked up",
                "refund processing",
                "refunded",
                "returned",
            ],
            default: "pending",
        },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending",
        },
        shippingAddress: {
            fullName: { type: String, required: true },
            phone: { type: String, required: true },
            addressLine: { type: String, required: true },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true },
        },
        cancellationReason: {
            type: String,
            default: "",
        },
        returnReason: {
            type: String,
            default: "",
        },
        returnRejectionReason: {
            type: String,
            default: "",
        },
        confirmedAt: { type: Date, default: null },
        shippedAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        cancelledAt: { type: Date, default: null },
        completedAt: { type: Date, default: null },
    },
    { timestamps: true }
)

const Order = mongoose.model("Order", orderSchema)

export default Order