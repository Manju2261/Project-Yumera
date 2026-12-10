import express from "express"
import authMiddleware from "../../authentication/middleware/authMiddleware.js"
import {
    submitReviewController,
    getOrderReviewsController,
    getUserReviewsController,
    deleteReviewController,
} from "../controllers/reviewController.js"

const router = express.Router()

router.use(authMiddleware)

router.post("/", submitReviewController)
router.get("/my", getUserReviewsController)
router.get("/order/:orderId", getOrderReviewsController)
router.delete("/:reviewId", deleteReviewController)

export default router