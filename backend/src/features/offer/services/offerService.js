import mongoose from "mongoose";
import Offer from "../models/Offer.js";
import Product from "../../product/models/Product.js";
import Category from "../../category/models/Category.js";

// Find Largest active offer between product offer and category offer
export const getBestOfferForProductService = async (productId, categoryId) => {
    const now = new Date();
    const queryConditions = [];
    if (productId) {
        queryConditions.push({ offerType: "product", productId });
    }
    if (categoryId) {
        queryConditions.push({ offerType: "category", categoryId });
    }

    if (queryConditions.length === 0) {
        return null;
    }

    const offers = await Offer.find({
        isActive: true,
        expiryDate: { $gte: now },
        $or: queryConditions,
    }).lean();

    if (offers.length === 0) {
        return null;
    }

    // Pick Highest discountPercentage offer
    return offers.reduce((best, current) =>
        current.discountPercentage > best.discountPercentage ? current : best
    );
};

// Admin: list all offers with product/category names
export const adminGetOffersService = async () => {
    return Offer.find()
        .populate("productId", "name")
        .populate("categoryId", "name")
        .sort({ createdAt: -1 })
        .lean();
};

// Admin: create a product or category offer with validations
export const adminCreateOfferService = async (data) => {
    const name = String(data.name || "").trim();
    const offerType = data.offerType;
    const discountPercentage = Number(data.discountPercentage);
    const expiryDate = data.expiryDate ? new Date(data.expiryDate) : null;

    if (!name || name.length < 3) {
        throw new Error("Offer name must be at least 3 characters");
    }
    if (!["product", "category"].includes(offerType)) {
        throw new Error("Offer type must be product or category");
    }
    if (
        !discountPercentage ||
        discountPercentage < 1 ||
        discountPercentage > 90
    ) {
        throw new Error("Discount percentage must be between 1 and 90");
    }
    if (
        !expiryDate ||
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate < new Date()
    ) {
        throw new Error("Please select a valid future expiry date");
    }

    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existingNameOffer = await Offer.findOne({
        name: { $regex: new RegExp(`^${escapedName}$`, "i") },
    });
    if (existingNameOffer) {
        throw new Error("An offer with this name already exists");
    }

    let productId = null;
    let categoryId = null;

    if (offerType === "product") {
        if (!mongoose.Types.ObjectId.isValid(data.productId)) {
            throw new Error("Please select a valid product");
        }
        const product = await Product.findById(data.productId);
        if (!product) {
            throw new Error("Selected product not found");
        }
        const existingProductOffer = await Offer.findOne({
            offerType: "product",
            productId: product._id,
            isActive: true,
            expiryDate: { $gte: new Date() },
        });
        if (existingProductOffer) {
            throw new Error("This product already has an active offer");
        }
        productId = product._id;
    } else {
        if (!mongoose.Types.ObjectId.isValid(data.categoryId)) {
            throw new Error("Please select a valid category");
        }
        const category = await Category.findById(data.categoryId);
        if (!category) {
            throw new Error("Selected category not found");
        }
        const existingCategoryOffer = await Offer.findOne({
            offerType: "category",
            categoryId: category._id,
            isActive: true,
            expiryDate: { $gte: new Date() },
        });
        if (existingCategoryOffer) {
            throw new Error("This category already has an active offer");
        }
        categoryId = category._id;
    }

    return Offer.create({
        name,
        offerType,
        productId,
        categoryId,
        discountPercentage,
        expiryDate,
        isActive: true,
    });
};

// Admin: toggle active/inactive
export const adminToggleOfferService = async (offerId) => {
    if (!mongoose.Types.ObjectId.isValid(offerId)) {
        throw new Error("Invalid offer ID");
    }
    const offer = await Offer.findById(offerId);
    if (!offer) {
        throw new Error("Offer not found");
    }
    offer.isActive = !offer.isActive;
    await offer.save();
    return offer;
};

// Admin: delete offer
export const adminDeleteOfferService = async (offerId) => {
    if (!mongoose.Types.ObjectId.isValid(offerId)) {
        throw new Error("Invalid offer ID");
    }
    const deleted = await Offer.findByIdAndDelete(offerId);
    if (!deleted) {
        throw new Error("Offer not found");
    }
    return deleted;
};
