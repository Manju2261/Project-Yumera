import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    adminGetOffersController,
    adminCreateOfferController,
    adminToggleOfferController,
    adminDeleteOfferController,
} from "../controllers/offerController.js";

const router = express.Router();

router
    .get("/", adminAuthMiddleware, adminGetOffersController)
    .post("/", adminAuthMiddleware, adminCreateOfferController)
    .patch("/:offerId/toggle", adminAuthMiddleware, adminToggleOfferController)
    .delete("/:offerId", adminAuthMiddleware, adminDeleteOfferController);

export default router;
