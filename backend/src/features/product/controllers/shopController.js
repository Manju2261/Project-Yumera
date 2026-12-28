import {
    getShopFiltersService,
    getShopProductsService,
    getShopProductDetailsService,
} from "../services/shopService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const getShopFiltersController = async (req, res) => {
    try {
        const data = await getShopFiltersService();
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

export const getShopProductsController = async (req, res) => {
    try {
        const data = await getShopProductsService(req.query);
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

export const getShopProductDetailsController = async (req, res) => {
    try {
        const data = await getShopProductDetailsService(req.params.productId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        });
    } catch (error) {
        const isNotFound =
            error.message === "Product not found" ||
            error.message === "Product unavailable";

        return res
            .status(
                isNotFound
                    ? HttpStatus.NOT_FOUND
                    : HttpStatus.INTERNAL_SERVER_ERROR
            )
            .json({
                success: false,
                message: error.message || ErrorMessage.INTERNAL_SERVER_ERROR,
            });
    }
};
