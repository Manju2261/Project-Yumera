import express from "express"
import authMiddleware from "../../authentication/middleware/authMiddleware.js"
import { getWalletController } from "../controllers/walletController.js"

const router = express.Router()

router.get("/", authMiddleware, getWalletController)

export default router