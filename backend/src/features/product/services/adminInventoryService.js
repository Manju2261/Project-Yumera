import mongoose from "mongoose";
import Variant from "../models/Variant.js";
import { getProductImageUrlService } from "./productS3Service.js";

// 1. Inventory List (Search, Stock Filter, Pagination)
export const adminGetInventoryService = async ({
    page = 1,
    limit = 10,
    search = "",
    stockFilter = "all",
}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.max(1, Number(limit) || 10);

    const allVariants = await Variant.find()
        .populate("productId", "name images imageUrl isDeleted")
        .sort({ stock: 1, updatedAt: -1 })
        .lean();

    // Soft-deleted
    const activeVariants = allVariants.filter(
        (variant) => variant.productId && !variant.productId.isDeleted
    );

    // Summary counts
    const totalVariants = activeVariants.length;
    const outOfStockCount = activeVariants.filter((v) => v.stock === 0).length;
    const lowStockCount = activeVariants.filter(
        (v) => v.stock > 0 && v.stock <= 5
    ).length;

    // Search & Stock Filter
    const trimmedSearch = search.trim().toLowerCase();
    const filteredVariants = activeVariants.filter((variant) => {
        const productName = (variant.productId?.name || "").toLowerCase();
        const variantSize = (variant.size || "").toLowerCase();
        const variantSku = (variant.sku || "").toLowerCase();

        const matchesSearch =
            !trimmedSearch ||
            productName.includes(trimmedSearch) ||
            variantSize.includes(trimmedSearch) ||
            variantSku.includes(trimmedSearch);

        if (!matchesSearch) return false;

        if (stockFilter === "out_of_stock") return variant.stock === 0;
        if (stockFilter === "low_stock")
            return variant.stock > 0 && variant.stock <= 5;
        if (stockFilter === "in_stock") return variant.stock > 5;
        return true;
    });

    const totalItems = filteredVariants.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const startIndex = (currentPage - 1) * perPage;
    const paginatedVariants = filteredVariants.slice(
        startIndex,
        startIndex + perPage
    );

    // Image URLs from S3
    const items = await Promise.all(
        paginatedVariants.map(async (variant) => {
            const imageKey =
                variant.productId?.images?.[0] ||
                variant.productId?.imageUrl ||
                "";
            const imageUrl = imageKey
                ? await getProductImageUrlService(imageKey)
                : "";

            return {
                _id: variant._id,
                productId: variant.productId?._id,
                productName: variant.productId?.name || "Product",
                imageUrl,
                size: variant.size,
                sku: variant.sku || "",
                price: variant.price,
                stock: variant.stock,
            };
        })
    );

    return {
        items,
        totalItems,
        totalPages,
        currentPage,
        summary: {
            totalVariants,
            lowStockCount,
            outOfStockCount,
        },
    };
};

// 2. Update Variant Stock
export const adminUpdateVariantStockService = async (variantId, stock) => {
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
        throw new Error("Invalid variant ID");
    }

    const parsedStock = Number(stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        throw new Error("Stock must be a whole number (0 or greater)");
    }

    const updatedVariant = await Variant.findByIdAndUpdate(
        variantId,
        { stock: parsedStock },
        { new: true }
    ).lean();

    if (!updatedVariant) {
        throw new Error("Product variant not found");
    }

    return updatedVariant;
};
