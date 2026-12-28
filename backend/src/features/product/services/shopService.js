import mongoose from "mongoose";
import Product from "../models/Product.js";
import Variant from "../models/Variant.js";
import Category from "../../category/models/Category.js";
import Subcategory from "../../category/models/Subcategory.js";
import { getProductImageUrlService } from "./productS3Service.js";

const signProductImages = async (imageKeys = []) => {
    return await Promise.all(
        imageKeys.map((imageKey) => getProductImageUrlService(imageKey))
    );
};

export const getShopFiltersService = async () => {
    const categories = await Category.find({ isActive: true })
        .select("_id name")
        .sort({ name: 1 })
        .lean();

    const activeCategoryIds = categories.map(
        (categoryItem) => categoryItem._id
    );

    const subcategories = await Subcategory.find({
        isActive: true,
        categoryId: { $in: activeCategoryIds },
    })
        .select("_id name categoryId")
        .sort({ name: 1 })
        .lean();

    return { categories, subcategories };
};

export const getShopProductsService = async (query = {}) => {
    const {
        search = "",
        category = "",
        subcategory = "",
        minPrice = "",
        maxPrice = "",
        sort = "newest",
        page = 1,
        limit = 12,
    } = query;

    // 1. Category & Subcategory Filter
    const activeCategories = await Category.find({ isActive: true })
        .select("_id")
        .lean();
    const activeCategoryIds = activeCategories.map(
        (categoryItem) => categoryItem._id
    );

    const subcategoryFilter = {
        isActive: true,
        categoryId: category ? category : { $in: activeCategoryIds },
    };

    const activeSubcategories = await Subcategory.find(subcategoryFilter)
        .select("_id")
        .lean();
    let allowedSubcategoryIds = activeSubcategories.map(
        (subcategoryItem) => subcategoryItem._id
    );

    if (subcategory) {
        const isAllowed = allowedSubcategoryIds.some(
            (allowedId) => allowedId.toString() === subcategory.toString()
        );
        allowedSubcategoryIds = isAllowed ? [subcategory] : [];
    }

    const filter = {
        isActive: true,
        subcategoryId: { $in: allowedSubcategoryIds },
    };

    // 2. Search
    if (search.trim()) {
        const searchRegex = new RegExp(search.trim(), "i");
        filter.$or = [{ name: searchRegex }, { fragranceFamily: searchRegex }];
    }

    // 3. Price Filter
    const minPriceValue = minPrice !== "" ? Number(minPrice) : null;
    const maxPriceValue = maxPrice !== "" ? Number(maxPrice) : null;

    if (minPriceValue !== null || maxPriceValue !== null) {
        const priceRange = {};
        if (minPriceValue !== null && !Number.isNaN(minPriceValue)) {
            priceRange.$gte = minPriceValue;
        }
        if (maxPriceValue !== null && !Number.isNaN(maxPriceValue)) {
            priceRange.$lte = maxPriceValue;
        }

        filter.$and = [
            {
                $or: [
                    { discountPrice: { $ne: null, ...priceRange } },
                    { discountPrice: null, price: priceRange },
                ],
            },
        ];
    }

    // 4. Sorting
    const sortMap = {
        price_asc: { price: 1 },
        price_desc: { price: -1 },
        name_asc: { name: 1 },
        name_desc: { name: -1 },
        newest: { createdAt: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    // 5. Pagination
    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.max(1, Math.min(48, Number(limit) || 6));
    const skip = (pageNumber - 1) * limitNumber;

    const [products, total] = await Promise.all([
        Product.find(filter)
            .collation({ locale: "en", strength: 2 })
            .populate({
                path: "subcategoryId",
                select: "name categoryId",
                populate: { path: "categoryId", select: "name" },
            })
            .sort(sortOption)
            .skip(skip)
            .limit(limitNumber)
            .lean(),
        Product.countDocuments(filter),
    ]);

    const productIds = products.map((product) => product._id);
    const variants = await Variant.find({
        productId: { $in: productIds },
    }).lean();

    const signedProducts = await Promise.all(
        products.map(async (product) => {
            const signedImages = await signProductImages(product.images || []);
            const productVariants = variants.filter(
                (variant) =>
                    variant.productId.toString() === product._id.toString()
            );

            return {
                ...product,
                imageUrl: signedImages[0] || "",
                images: signedImages,
                variants: productVariants,
            };
        })
    );

    return {
        products: signedProducts,
        total,
        page: pageNumber,
        totalPages: Math.ceil(total / limitNumber) || 1,
    };
};

export const getShopProductDetailsService = async (productId) => {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new Error("Product not found");
    }

    const product = await Product.findOne({ _id: productId, isActive: true })
        .populate({
            path: "subcategoryId",
            select: "name isActive categoryId",
            populate: { path: "categoryId", select: "name isActive" },
        })
        .lean();

    if (
        !product ||
        !product.subcategoryId?.isActive ||
        !product.subcategoryId?.categoryId?.isActive
    ) {
        throw new Error("Product unavailable");
    }

    const [signedImages, variants, relatedRaw] = await Promise.all([
        signProductImages(product.images || []),
        Variant.find({ productId: product._id }).lean(),
        Product.find({
            _id: { $ne: product._id },
            subcategoryId: product.subcategoryId._id,
            isActive: true,
        })
            .populate({
                path: "subcategoryId",
                select: "name categoryId",
                populate: { path: "categoryId", select: "name" },
            })
            .limit(4)
            .lean(),
    ]);

    const relatedProducts = await Promise.all(
        relatedRaw.map(async (relatedItem) => {
            const itemImages = await signProductImages(
                relatedItem.images || []
            );
            return {
                ...relatedItem,
                imageUrl: itemImages[0] || "",
                images: itemImages,
            };
        })
    );

    return {
        product: {
            ...product,
            imageUrl: signedImages[0] || "",
            images: signedImages,
            variants,
        },
        relatedProducts,
    };
};
