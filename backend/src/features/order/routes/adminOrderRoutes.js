import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    adminGetOrdersController,
    adminGetOrderDetailsController,
    adminUpdateOrderStatusController,
} from "../controllers/adminOrderController.js";

const router = express.Router();

// Admin login check for all routes below
router.use(adminAuthMiddleware);

router.get("/", adminGetOrdersController);
router.get("/:orderId", adminGetOrderDetailsController);
router.patch("/:orderId/status", adminUpdateOrderStatusController);

export default router;
