import express from "express";
import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import {
    getWishlistController,
    toggleWishlistController,
    removeWishlistItemController,
} from "../controllers/wishlistController.js";

const router = express.Router();

router
    .get("/", authMiddleware, getWishlistController)
    .post("/toggle", authMiddleware, toggleWishlistController)
    .delete("/:wishlistId", authMiddleware, removeWishlistItemController);

export default router;
