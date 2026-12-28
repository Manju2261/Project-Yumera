import {
    updateUserProfileService,
    addUserAddressService,
    updateUserAddressService,
    deleteUserAddressService,
    setDefaultUserAddressService,
    updateUserProfileImageService,
} from "../userServices/userService.js";

import { validateUserAddress } from "../userValidators/userAddressValidator.js";
import { getUserProfileImageUrlService } from "../userServices/userS3Service.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage } from "../../../utils/messages.js"; //

//-----------------------------------------------------
// Get User profile

const getUserProfileController = async (req, res) => {
    try {
        const user = req.user;

        const profileImageUrl = await getUserProfileImageUrlService(
            user.profileImageKey
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.PROFILE_FETCHED,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                authProvider: user.authProvider,
                profileImageKey: user.profileImageKey,
                profileImageUrl,
                addresses: user.addresses,
            },
        });
    } catch (error) {
        console.error("Get user profile error:", error);

        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Failed to fetch user profile",
        });
    }
};

//------------------------------------------------------------
//Update User Profile

const updateUserProfileController = async (req, res) => {
    try {
        const { name, phone } = req.body;

        const user = await updateUserProfileService(req.user._id, {
            name,
            phone,
        });

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.PROFILE_UPDATED,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                authProvider: user.authProvider,
                addresses: user.addresses,
            },
        });
    } catch (error) {
        const statusCode =
            error.message === "User not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.BAD_REQUEST;

        return res.status(statusCode).json({
            success: false,
            message: error.message,
        });
    }
};

//---------------------------------------------------------------
// Add user Addreess

const addUserAddressController = async (req, res) => {
    try {
        const validationError = validateUserAddress(req.body);

        if (validationError) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: validationError,
            });
        }

        const {
            fullName,
            phone,
            addressLine,
            city,
            state,
            pincode,
            isDefault,
        } = req.body;

        const addresses = await addUserAddressService(req.user._id, {
            fullName,
            phone,
            addressLine,
            city,
            state,
            pincode,
            isDefault,
        });

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: SuccessMessage.ADDRESS_ADDED,
            addresses,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

//-----------------------------------------------------------
//Update User Address

const updateUserAddressController = async (req, res) => {
    try {
        const validationError = validateUserAddress(req.body, true);

        if (validationError) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: validationError,
            });
        }

        const { addressId } = req.params;

        const addresses = await updateUserAddressService(
            req.user._id,
            addressId,
            req.body
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.ADDRESS_UPDATED,
            addresses,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

//---------------------------------------------------------------
//Delete User Address

const deleteUserAddressController = async (req, res) => {
    try {
        const { addressId } = req.params;

        const addresses = await deleteUserAddressService(
            req.user._id,
            addressId
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.ADDRESS_DELETED,
            addresses,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

//-----------------------------------------------------
//Set Default Address

const setDefaultUserAddressController = async (req, res) => {
    try {
        const { addressId } = req.params;

        const addresses = await setDefaultUserAddressService(
            req.user._id,
            addressId
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DEFAULT_ADDRESS_UPDATED,
            addresses,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

//---------------------------------------------------------------
//Image Update - Use Profile

const updateUserProfileImageController = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: "Please select a profile image",
            });
        }

        const profileImageKey = await updateUserProfileImageService(
            req.user._id,
            req.file
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.PROFILE_IMAGE_UPDATED,
            profileImageKey,
        });
    } catch (error) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: error.message || "Failed to update profile image",
        });
    }
};

//--------------------------------------------------------------------

export {
    getUserProfileController,
    updateUserProfileController,
    addUserAddressController,
    updateUserAddressController,
    deleteUserAddressController,
    setDefaultUserAddressController,
    updateUserProfileImageController,
};
