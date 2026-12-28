// Admin authentication API routes.
import express from "express";
import {
    adminLoginController,
    adminGetProfileController,
    adminRefreshTokenController,
    adminLogoutController,
} from "../adminControllers/adminAuthController.js";

import adminAuthMiddleware from "../adminMiddleware/adminAuthMiddleware.js";
const adminAuthRoutes = express.Router();

adminAuthRoutes
    .post("/login", adminLoginController)
    .get("/me", adminAuthMiddleware, adminGetProfileController)
    .post("/refresh", adminRefreshTokenController)
    .post("/logout", adminLogoutController);

export default adminAuthRoutes;
