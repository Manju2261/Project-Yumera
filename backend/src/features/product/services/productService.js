import mongoose from "mongoose";
import Product from "../models/Product.js";
import Variant from "../models/Variant.js";
import Subcategory from "../../category/models/Subcategory.js";
import {
    uploadProductImagesService,
    getProductImageUrlService,
} from "./productS3Service.js";

const signProductImages = async (imageKeys = []) => {
    return await Promise.all(
        imageKeys.map((imageKey) => getProductImageUrlService(imageKey))
    );
};

//------------------------------------------------------------------------------------------------
//Create multiple product variant documents

const buildVariantDocs = (parsedVariants, productId, fallbackPrice) => {
    return parsedVariants.map((variantItem, index) => {
        const originalPrice = Number(
            variantItem.originalPrice || fallbackPrice
        );
        const salePrice = Number(variantItem.price || originalPrice);
        const stockCount = Number(variantItem.stock || 0);

        if (originalPrice <= 0 || salePrice <= 0) {
            throw new Error("Variant price must be greater than 0");
        }
        if (salePrice > originalPrice) {
            throw new Error("Variant sale price cannot exceed regular price");
        }
        if (stockCount < 0) {
            throw new Error("Variant stock cannot be negative");
        }

        const sizeLabel = variantItem.size || "50ml";
        const defaultSku = `YUM-${productId.toString().slice(-5).toUpperCase()}-${sizeLabel.replace(/\s+/g, "")}-${index + 1}`;

        return {
            productId,
            size: sizeLabel,
            sku: variantItem.sku?.trim() || defaultSku,
            originalPrice,
            price: salePrice,
            stock: stockCount,
            isFeatured: index === 0,
        };
    });
};

//--------------------------------------------------------------------------------------------------
// 1. Create Product

const createProductService = async (data, files) => {
    if (!files || files.length < 3) {
        throw new Error("Minimum 3 product images are required");
    }

    const subcategory = await Subcategory.findById(data.subcategoryId);
    if (!subcategory) {
        throw new Error("Subcategory not found");
    }

    const stockNumber = Number(data.stock || 0);
    const parsedVariants = data.variants
        ? typeof data.variants === "string"
            ? JSON.parse(data.variants)
            : data.variants
        : [
              {
                  size: data.size || "50ml",
                  originalPrice: data.price,
                  price: data.discountPrice || data.price,
                  stock: stockNumber,
              },
          ];

    const featuredVariant = parsedVariants[0];
    const priceNumber = Number(featuredVariant?.originalPrice || data.price);
    const featuredSalePrice = Number(
        featuredVariant?.price || data.discountPrice || priceNumber
    );
    const discountNumber =
        featuredSalePrice < priceNumber ? featuredSalePrice : null;

    if (discountNumber !== null && discountNumber >= priceNumber) {
        throw new Error("Discount price must be less than regular price");
    }

    const totalStock = parsedVariants.reduce(
        (sum, variantItem) => sum + Number(variantItem.stock || 0),
        0
    );
    const imageKeys = await uploadProductImagesService(files);

    const product = await Product.create({
        subcategoryId: data.subcategoryId,
        name: data.name.trim(),
        description: data.description.trim(),
        fragranceFamily: data.fragranceFamily?.trim() || "",
        topNotes: data.topNotes?.trim() || "",
        heartNotes: data.heartNotes?.trim() || "",
        baseNotes: data.baseNotes?.trim() || "",
        longevity: data.longevity?.trim() || "",
        price: priceNumber,
        discountPrice: discountNumber,
        imageUrl: imageKeys[0],
        images: imageKeys,
        stock: totalStock,
        isActive:
            data.isActive !== undefined
                ? data.isActive === "true" || data.isActive === true
                : true,
    });

    const variantDocs = buildVariantDocs(
        parsedVariants,
        product._id,
        priceNumber
    );
    const variants = await Variant.insertMany(variantDocs);

    return { product, variants };
};

//----------------------------------------------------------------------------------------------
// 2. Update Product

const updateProductService = async (productId, data, newFiles = []) => {
    const product = await Product.findById(productId);
    if (!product) {
        throw new Error("Product not found");
    }

    const existingVariants = await Variant.find({ productId: product._id });

    // Combine existing S3 keys and new uploaded S3 keys
    const keptKeys = data.existingImages
        ? typeof data.existingImages === "string"
            ? JSON.parse(data.existingImages)
            : data.existingImages
        : product.images || [];

    const uploadedKeys =
        newFiles.length > 0 ? await uploadProductImagesService(newFiles) : [];
    const finalImages = [...keptKeys, ...uploadedKeys];

    if (finalImages.length < 3) {
        throw new Error("Minimum 3 product images are required");
    }

    const priceNumber =
        data.price !== undefined ? Number(data.price) : product.price;
    const discountNumber =
        data.discountPrice !== undefined
            ? data.discountPrice
                ? Number(data.discountPrice)
                : null
            : product.discountPrice;

    if (discountNumber !== null && discountNumber >= priceNumber) {
        throw new Error("Discount price must be less than regular price");
    }

    if (data.subcategoryId) product.subcategoryId = data.subcategoryId;
    if (data.name !== undefined) product.name = data.name.trim();
    if (data.description !== undefined)
        product.description = data.description.trim();
    if (data.fragranceFamily !== undefined)
        product.fragranceFamily = data.fragranceFamily.trim();
    if (data.topNotes !== undefined) product.topNotes = data.topNotes.trim();
    if (data.heartNotes !== undefined)
        product.heartNotes = data.heartNotes.trim();
    if (data.baseNotes !== undefined) product.baseNotes = data.baseNotes.trim();
    if (data.longevity !== undefined) product.longevity = data.longevity.trim();
    if (data.isActive !== undefined) {
        product.isActive = data.isActive === "true" || data.isActive === true;
    }

    const parsedVariants = data.variants
        ? typeof data.variants === "string"
            ? JSON.parse(data.variants)
            : data.variants
        : null;

    if (parsedVariants) {
        product.stock = parsedVariants.reduce(
            (sum, variantItem) => sum + Number(variantItem.stock || 0),
            0
        );
    } else if (data.stock !== undefined) {
        product.stock = Number(data.stock);
    }

    product.price = priceNumber;
    product.discountPrice = discountNumber;
    product.imageUrl = finalImages[0];
    product.images = finalImages;
    await product.save();

    let updatedVariants = existingVariants;
    if (parsedVariants) {
        await Variant.deleteMany({ productId: product._id });
        const variantDocs = buildVariantDocs(
            parsedVariants,
            product._id,
            priceNumber
        );
        updatedVariants = await Variant.insertMany(variantDocs);
    }

    return { product, variants: updatedVariants };
};

// 3. Soft Delete Product
const softDeleteProductService = async (productId) => {
    const product = await Product.findByIdAndUpdate(
        productId,
        { isActive: false },
        { returnDocument: "after" }
    );
    if (!product) {
        throw new Error("Product not found");
    }
    return product;
};

// 4. Admin Get All Products
const adminGetAllProductsService = async (
    page = 1,
    limit = 5,
    search = "",
    categoryId = "",
    status = ""
) => {
    // Search & Filters
    const filter = {};
    if (search) {
        const orConditions = [{ name: { $regex: search, $options: "i" } }];
        if (mongoose.Types.ObjectId.isValid(search)) {
            orConditions.push({ _id: search });
        }
        filter.$or = orConditions;
    }

    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
        const matchingSubcategories = await Subcategory.find({ categoryId })
            .select("_id")
            .lean();
        const subcategoryIds = matchingSubcategories.map((sub) => sub._id);
        filter.subcategoryId = { $in: subcategoryIds };
    }

    if (status === "active") {
        filter.isActive = true;
    } else if (status === "inactive") {
        filter.isActive = false;
    }

    // Pagination
    const skip = (page - 1) * limit;

    const [products, totalProducts] = await Promise.all([
        Product.find(filter)
            .populate({
                path: "subcategoryId",
                select: "name categoryId",
                populate: { path: "categoryId", select: "name" },
            })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Product.countDocuments(filter),
    ]);

    const enrichedProducts = await Promise.all(
        products.map(async (productItem) => {
            const variants = await Variant.find({ productId: productItem._id });
            const signedThumbnail = await getProductImageUrlService(
                productItem.imageUrl
            );
            const signedImages = await signProductImages(
                productItem.images || []
            );

            return {
                ...productItem.toObject(),
                signedImageUrl: signedThumbnail,
                signedImages,
                variants,
            };
        })
    );

    return {
        products: enrichedProducts,
        pagination: {
            currentPage: page,
            totalPages: Math.ceil(totalProducts / limit),
            totalProducts,
            limit,
        },
    };
};

export {
    createProductService,
    updateProductService,
    softDeleteProductService,
    adminGetAllProductsService,
};
