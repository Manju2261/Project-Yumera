import express from "express";
import {
    getShopFiltersController,
    getShopProductsController,
    getShopProductDetailsController,
} from "../controllers/shopController.js";

const router = express.Router();

router
    .get("/filters", getShopFiltersController)
    .get("/", getShopProductsController)
    .get("/:productId", getShopProductDetailsController);

export default router;
