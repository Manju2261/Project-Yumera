import Review from "../models/Review.js";
import Order from "../../order/models/Order.js";
import OrderItem from "../../order/models/OrderItem.js";
import { getProductImageUrlService } from "../../product/services/productS3Service.js";
import HttpStatus from "../../../utils/httpStatus.js";

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

export const submitReviewService = async (
    userId,
    { orderId, productId, rating, comment }
) => {
    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
        throw createError(
            "Please select a rating between 1 and 5 stars",
            HttpStatus.BAD_REQUEST
        );
    }

    if (!comment || !comment.trim()) {
        throw createError(
            "Please write your review before submitting",
            HttpStatus.BAD_REQUEST
        );
    }

    if (comment.trim().length > 500) {
        throw createError(
            "Review cannot exceed 500 characters",
            HttpStatus.BAD_REQUEST
        );
    }

    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
        throw createError("Order not found", HttpStatus.NOT_FOUND);
    }

    if (order.status !== "delivered") {
        throw createError(
            "Only delivered orders can be reviewed",
            HttpStatus.BAD_REQUEST
        );
    }

    const validItem = await OrderItem.findOne({
        orderId,
        productId,
        status: { $nin: ["cancelled", "returned"] },
    });

    if (!validItem) {
        throw createError(
            "This product is not eligible for review in this order",
            HttpStatus.BAD_REQUEST
        );
    }

    const review = await Review.findOneAndUpdate(
        { userId, productId, orderId },
        {
            rating: numericRating,
            comment: comment.trim(),
        },
        { upsert: true, new: true, runValidators: true }
    );

    return review;
};

export const getOrderReviewsService = async (userId, orderId) => {
    return Review.find({ userId, orderId });
};

export const getUserReviewsService = async (userId) => {
    const reviews = await Review.find({ userId })
        .populate("productId", "name images variants")
        .populate("orderId", "createdAt orderNumber")
        .sort({ createdAt: -1 })
        .lean();

    return Promise.all(
        reviews.map(async (review) => {
            const firstImageKey = review.productId?.images?.[0];
            const productImageUrl = firstImageKey
                ? await getProductImageUrlService(firstImageKey)
                : "";
            return {
                ...review,
                productImageUrl,
            };
        })
    );
};

export const deleteReviewService = async (userId, reviewId) => {
    const deletedReview = await Review.findOneAndDelete({
        _id: reviewId,
        userId,
    });
    if (!deletedReview) {
        throw createError("Review not found", HttpStatus.NOT_FOUND);
    }
    return deletedReview;
};

export const getProductReviewsService = async (productId) => {
    const reviews = await Review.find({ productId })
        .populate("userId", "name")
        .sort({ createdAt: -1 })
        .lean();

    const totalReviews = reviews.length;
    const totalScore = reviews.reduce((sum, item) => sum + item.rating, 0);
    const averageRating =
        totalReviews > 0 ? Number((totalScore / totalReviews).toFixed(1)) : 0;

    const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => {
        const count = reviews.filter((item) => item.rating === star).length;
        const percent =
            totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
        return { star, count, percent };
    });

    return {
        reviews,
        averageRating,
        totalReviews,
        ratingBreakdown,
    };
};
