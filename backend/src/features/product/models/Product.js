import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
    {
        subcategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subcategory",
            required: [true, "Subcategory is required"],
        },
        name: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
        },
        price: {
            type: Number,
            required: [true, "Price is required"],
            min: 0,
        },
        discountPrice: {
            type: Number,
            default: null,
            min: 0,
        },
        imageUrl: {
            type: String,
            default: "",
        },
        images: {
            type: [String],
            default: [],
        },
        fragranceFamily: {
            type: String,
            trim: true,
            default: "",
        },
        topNotes: {
            type: String,
            trim: true,
            default: "",
        },
        heartNotes: {
            type: String,
            trim: true,
            default: "",
        },
        baseNotes: {
            type: String,
            trim: true,
            default: "",
        },
        longevity: {
            type: String,
            trim: true,
            default: "",
        },
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
