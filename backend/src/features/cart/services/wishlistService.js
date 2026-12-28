import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../../product/models/Product.js";
import Variant from "../../product/models/Variant.js";
import { getProductImageUrlService } from "../../product/services/productS3Service.js";

export const getWishlistService = async (userId) => {
    const items = await Wishlist.find({ userId })
        .populate({
            path: "productId",
            populate: {
                path: "subcategoryId",
                select: "name isActive categoryId",
                populate: {
                    path: "categoryId",
                    select: "name isActive",
                },
            },
        })
        .populate("variantId")
        .sort({ createdAt: -1 })
        .lean();

    const formattedItems = await Promise.all(
        items.map(async (item) => {
            const product = item.productId;
            const variant = item.variantId;

            const isAvailable = Boolean(
                product &&
                product.isActive &&
                product.subcategoryId?.isActive &&
                product.subcategoryId?.categoryId?.isActive &&
                variant
            );

            const imageUrl = product?.images?.[0]
                ? await getProductImageUrlService(product.images[0])
                : "";

            return {
                _id: item._id,
                productId: product?._id || null,
                variantId: variant?._id || null,
                name: product?.name || "Unavailable Product",
                size: variant?.size || "",
                price:
                    variant?.price ??
                    product?.discountPrice ??
                    product?.price ??
                    0,
                originalPrice: variant?.originalPrice ?? product?.price ?? 0,
                stock: variant?.stock ?? 0,
                imageUrl,
                isAvailable,
                createdAt: item.createdAt,
            };
        })
    );

    return { items: formattedItems };
};

export const toggleWishlistService = async (userId, productId, variantId) => {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new Error("Invalid product");
    }

    const product = await Product.findOne({ _id: productId, isActive: true })
        .populate({
            path: "subcategoryId",
            select: "isActive categoryId",
            populate: { path: "categoryId", select: "isActive" },
        })
        .lean();

    if (
        !product ||
        !product.subcategoryId?.isActive ||
        !product.subcategoryId?.categoryId?.isActive
    ) {
        throw new Error("Product is unavailable");
    }

    let targetVariantId = variantId;
    if (!targetVariantId) {
        const defaultVariant = await Variant.findOne({ productId }).lean();
        if (!defaultVariant) throw new Error("Product variant not found");
        targetVariantId = defaultVariant._id;
    }

    const existing = await Wishlist.findOne({
        userId,
        productId,
        variantId: targetVariantId,
    });

    if (existing) {
        await Wishlist.deleteOne({ _id: existing._id });
        return { added: false, message: "Removed from wishlist" };
    }

    await Wishlist.create({
        userId,
        productId,
        variantId: targetVariantId,
    });

    return { added: true, message: "Added to wishlist" };
};

export const removeWishlistItemService = async (userId, wishlistId) => {
    if (!mongoose.Types.ObjectId.isValid(wishlistId)) {
        throw new Error("Invalid wishlist item");
    }

    await Wishlist.deleteOne({ _id: wishlistId, userId });
    return { message: "Removed from wishlist" };
};
