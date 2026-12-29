import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import productUploadMiddleware from "../middlewares/productUploadMiddleware.js";
import {
    createProductController,
    updateProductController,
    softDeleteProductController,
    adminGetAllProductsController,
} from "../controllers/AdminProductController.js";

const router = express.Router();

router.use(adminAuthMiddleware);

router
    .get("/", adminGetAllProductsController)
    .post(
        "/",
        productUploadMiddleware.array("images", 10),
        createProductController
    )
    .patch(
        "/:productId",
        productUploadMiddleware.array("images", 10),
        updateProductController
    )
    .patch("/:productId/delete", softDeleteProductController);

export default router;
