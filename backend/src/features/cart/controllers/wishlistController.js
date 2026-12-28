import {
    getWishlistService,
    toggleWishlistService,
    removeWishlistItemService,
} from "../services/wishlistService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const getWishlistController = async (req, res) => {
    try {
        const data = await getWishlistService(req.user._id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        });
    } catch (error) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: error.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

export const toggleWishlistController = async (req, res) => {
    try {
        const { productId, variantId } = req.body;
        const result = await toggleWishlistService(
            req.user._id,
            productId,
            variantId
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

export const removeWishlistItemController = async (req, res) => {
    try {
        const result = await removeWishlistItemService(
            req.user._id,
            req.params.wishlistId
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};
