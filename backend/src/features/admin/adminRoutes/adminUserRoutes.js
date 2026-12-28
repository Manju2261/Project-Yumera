// Admin user management routes.
import express from "express";

import adminAuthMiddleware from "../adminMiddleware/adminAuthMiddleware.js";

import {
    adminBlockUserController,
    adminUnblockUserController,
    adminGetAllUsersController,
} from "../adminControllers/adminUserController.js";

const adminUserRoutes = express.Router();

adminUserRoutes
    .get("/", adminAuthMiddleware, adminGetAllUsersController)
    .patch("/:userId/block", adminAuthMiddleware, adminBlockUserController)
    .patch("/:userId/unblock", adminAuthMiddleware, adminUnblockUserController);

export default adminUserRoutes;
