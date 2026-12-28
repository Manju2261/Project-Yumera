import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    adminGetCouponsController,
    adminCreateCouponController,
    adminToggleCouponController,
    adminDeleteCouponController,
} from "../controllers/couponController.js";

const router = express.Router();

router
    .get("/", adminAuthMiddleware, adminGetCouponsController)
    .post("/", adminAuthMiddleware, adminCreateCouponController)
    .patch(
        "/:couponId/toggle",
        adminAuthMiddleware,
        adminToggleCouponController
    )
    .delete("/:couponId", adminAuthMiddleware, adminDeleteCouponController);

export default router;
