import express from "express";
import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import {
    getWalletController,
    createWalletTopupController,
    verifyWalletTopupController,
} from "../controllers/walletController.js";

const router = express.Router();

router
    .get("/", authMiddleware, getWalletController)
    .post("/topup/create-order", authMiddleware, createWalletTopupController)
    .post("/topup/verify", authMiddleware, verifyWalletTopupController);

export default router;
