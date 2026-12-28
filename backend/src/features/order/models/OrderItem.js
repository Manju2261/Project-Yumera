import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        orderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
        },
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        variantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Variant",
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        size: {
            type: String,
            default: "",
        },
        imageKey: {
            type: String,
            default: "",
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        originalPrice: {
            type: Number,
            required: true,
        },
        price: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "processing",
                "shipped",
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
        cancellationReason: {
            type: String,
            default: "",
        },
        returnReason: {
            type: String,
            default: "",
        },
        confirmedAt: { type: Date, default: null },
        processingAt: { type: Date, default: null },
        shippedAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        cancelledAt: { type: Date, default: null },
        returnedAt: { type: Date, default: null },
    },
    { timestamps: true }
);

const OrderItem = mongoose.model("OrderItem", orderItemSchema);

export default OrderItem;
