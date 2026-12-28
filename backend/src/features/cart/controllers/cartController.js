import {
    getCartService,
    addToCartService,
    updateCartItemQtyService,
    removeCartItemService,
} from "../services/cartService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const getCartController = async (req, res) => {
    try {
        const data = await getCartService(req.user._id);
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

export const addToCartController = async (req, res) => {
    try {
        const { productId, variantId, quantity } = req.body;
        const data = await addToCartService(
            req.user._id,
            productId,
            variantId,
            quantity
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Added to cart",
            ...data,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateCartItemQtyController = async (req, res) => {
    try {
        const { quantity } = req.body;
        const data = await updateCartItemQtyService(
            req.user._id,
            req.params.cartItemId,
            quantity
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Cart updated",
            ...data,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

export const removeCartItemController = async (req, res) => {
    try {
        const data = await removeCartItemService(
            req.user._id,
            req.params.cartItemId
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Item removed from cart",
            ...data,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};
