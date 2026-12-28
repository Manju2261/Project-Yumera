import express from "express";
import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import {
    getMyReferralController,
    applyReferralCodeController,
} from "../controllers/referralController.js";

const router = express.Router();

router
    .get("/my-code", authMiddleware, getMyReferralController)
    .post("/apply", authMiddleware, applyReferralCodeController);

export default router;
