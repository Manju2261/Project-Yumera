import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    adminGetInventoryController,
    adminUpdateVariantStockController,
} from "../controllers/adminInventoryController.js";

const router = express.Router();

router.use(adminAuthMiddleware);

router.get("/", adminGetInventoryController);
router.patch("/:variantId", adminUpdateVariantStockController);

export default router;
