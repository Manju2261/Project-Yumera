import express from "express";
import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import {
    getCartController,
    addToCartController,
    updateCartItemQtyController,
    removeCartItemController,
} from "../controllers/cartController.js";

const router = express.Router();

router
    .get("/", authMiddleware, getCartController)
    .post("/add", authMiddleware, addToCartController)
    .patch("/:cartItemId", authMiddleware, updateCartItemQtyController)
    .delete("/:cartItemId", authMiddleware, removeCartItemController);

export default router;
