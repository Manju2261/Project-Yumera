import {
    submitReviewService,
    getOrderReviewsService,
    getUserReviewsService,
    deleteReviewService,
    getProductReviewsService,
} from "../services/reviewService.js";
import HttpStatus from "../../../utils/httpStatus.js";

export const submitReviewController = async (req, res) => {
    try {
        const review = await submitReviewService(req.user._id, req.body);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Review submitted successfully",
            review,
        });
    } catch (err) {
        return res
            .status(err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
            .json({
                success: false,
                message: err.message || "Failed to submit review",
            });
    }
};

export const getOrderReviewsController = async (req, res) => {
    try {
        const reviews = await getOrderReviewsService(
            req.user._id,
            req.params.orderId
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            reviews,
        });
    } catch (err) {
        return res
            .status(err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
            .json({
                success: false,
                message: err.message || "Failed to load reviews",
            });
    }
};

export const getUserReviewsController = async (req, res) => {
    try {
        const reviews = await getUserReviewsService(req.user._id);
        return res.status(HttpStatus.OK).json({
            success: true,
            reviews,
        });
    } catch (err) {
        return res
            .status(err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
            .json({
                success: false,
                message: err.message || "Failed to load your reviews",
            });
    }
};

export const deleteReviewController = async (req, res) => {
    try {
        await deleteReviewService(req.user._id, req.params.reviewId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Review deleted successfully",
        });
    } catch (err) {
        return res
            .status(err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
            .json({
                success: false,
                message: err.message || "Failed to delete review",
            });
    }
};

export const getProductReviewsController = async (req, res) => {
    try {
        const data = await getProductReviewsService(req.params.productId);
        return res.status(HttpStatus.OK).json({
            success: true,
            ...data,
        });
    } catch (err) {
        return res
            .status(err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
            .json({
                success: false,
                message: err.message || "Failed to load product reviews",
            });
    }
};
