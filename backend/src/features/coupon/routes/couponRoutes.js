import express from "express";
import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import {
    getAvailableCouponsController,
    applyCouponController,
} from "../controllers/couponController.js";

const router = express.Router();

router
    .get("/available", authMiddleware, getAvailableCouponsController)
    .post("/apply", authMiddleware, applyCouponController);

export default router;
