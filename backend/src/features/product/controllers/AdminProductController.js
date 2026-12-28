import {
    createProductService,
    updateProductService,
    softDeleteProductService,
    adminGetAllProductsService,
} from "../services/productService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

//-------------------------------------------------------------
//Create Product Controller

const createProductController = async (req, res) => {
    try {
        const { name, subcategoryId, description, price } = req.body;

        if (!name || !subcategoryId || !description || !price) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message:
                    "Name, subcategory, description and price are required",
            });
        }

        const result = await createProductService(req.body, req.files);
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Product created successfully",
            ...result,
        });
    } catch (error) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: error.message,
        });
    }
};

//-------------------------------------------------------------
//Update Product Controller

const updateProductController = async (req, res) => {
    try {
        const { productId } = req.params;
        const result = await updateProductService(
            productId,
            req.body,
            req.files || []
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Product updated successfully",
            ...result,
        });
    } catch (error) {
        const status =
            error.message === "Product not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.BAD_REQUEST;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};

const softDeleteProductController = async (req, res) => {
    try {
        const { productId } = req.params;
        const product = await softDeleteProductService(productId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Product deactivated successfully",
            product,
        });
    } catch (error) {
        const status =
            error.message === "Product not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.INTERNAL_SERVER_ERROR;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};

//-------------------------------------------------------------------
//Admin Get All Products Controller

const adminGetAllProductsController = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 8));
        const search = (req.query.search || "").trim();
        const categoryId = (req.query.categoryId || "").trim();
        const status = (req.query.status || "").trim();

        const result = await adminGetAllProductsService(
            page,
            limit,
            search,
            categoryId,
            status
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...result,
        });
    } catch (error) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

//----------------------------------------------------
export {
    createProductController,
    updateProductController,
    softDeleteProductController,
    adminGetAllProductsController,
};
