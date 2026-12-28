import express from "express";

import {
    getUserProfileController,
    updateUserProfileController,
    addUserAddressController,
    updateUserAddressController,
    deleteUserAddressController,
    setDefaultUserAddressController,
    updateUserProfileImageController,
} from "../userControllers/userController.js";

import authMiddleware from "../../authentication/middleware/authMiddleware.js";
import userUploadMiddleware from "../userMiddlewares/userUploadMiddleware.js";

//------------------------------------------------------------
const router = express.Router();

router
    .get("/profile", authMiddleware, getUserProfileController)
    .patch("/profile", authMiddleware, updateUserProfileController)
    .post("/addresses", authMiddleware, addUserAddressController)
    .patch("/addresses/:addressId", authMiddleware, updateUserAddressController)
    .delete(
        "/addresses/:addressId",
        authMiddleware,
        deleteUserAddressController
    )
    .patch(
        "/addresses/:addressId/default",
        authMiddleware,
        setDefaultUserAddressController
    )
    .post(
        "/profile/image",
        authMiddleware,
        userUploadMiddleware.single("profileImage"),
        updateUserProfileImageController
    );

export default router;
