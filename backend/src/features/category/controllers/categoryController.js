import {
    createCategoryService,
    updateCategoryService,
    softDeleteCategoryService,
    getAllCategoriesService,
    createSubcategoryService,
    updateSubcategoryService,
    softDeleteSubcategoryService,
    getAllSubcategoriesService,
} from "../services/CategoryServices.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

//....................................................................
// 1. CATEGORY CONTROLLERS
//....................................................................

//Create Ctegory
//---------------
const createCategoryController = async (req, res) => {
    try {
        const { name, isActive } = req.body;
        if (!name || !name.trim()) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: "Category name is required",
            });
        }

        const category = await createCategoryService(name, isActive);
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Category created successfully",
            category,
        });
    } catch (error) {
        const status =
            error.message === "Category already exists"
                ? HttpStatus.CONFLICT
                : HttpStatus.INTERNAL_SERVER_ERROR;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//---------------------------------------------------------------
//Update Ctegory
//--------------

const updateCategoryController = async (req, res) => {
    try {
        const { categoryId } = req.params;
        const { name, isActive } = req.body;

        const category = await updateCategoryService(categoryId, {
            name,
            isActive,
        });
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Category updated successfully",
            category,
        });
    } catch (error) {
        const status =
            error.message === "Category not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.BAD_REQUEST;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//-------------------------------------------------------------------
//Soft Delete Ctegory
//--------------------

const softDeleteCategoryController = async (req, res) => {
    try {
        const { categoryId } = req.params;
        const category = await softDeleteCategoryService(categoryId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Category deactivated successfully",
            category,
        });
    } catch (error) {
        const status =
            error.message === "Category not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.INTERNAL_SERVER_ERROR;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//-----------------------------------------------------------------------
//Get All Category
//-----------------

const getAllCategoriesController = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );
        const search = (req.query.search || "").trim();

        const result = await getAllCategoriesService(page, limit, search);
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

// ........................................................................................
// 2. SUBCATEGORY CONTROLLERS
// ........................................................................................

//Create Subcategory
const createSubcategoryController = async (req, res) => {
    try {
        const { categoryId, name, description, isActive } = req.body;
        if (!categoryId || !name || !name.trim()) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: "Parent category and subcategory name are required",
            });
        }

        const subcategory = await createSubcategoryService({
            categoryId,
            name,
            description,
            isActive,
        });
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Subcategory created successfully",
            subcategory,
        });
    } catch (error) {
        const status = error.message.includes("already exists")
            ? HttpStatus.CONFLICT
            : error.message === "Parent category not found"
              ? HttpStatus.NOT_FOUND
              : HttpStatus.BAD_REQUEST;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//---------------------------------------------------------------------------------------------
//Update Subcategory
//-------------------

const updateSubcategoryController = async (req, res) => {
    try {
        const { subcategoryId } = req.params;
        const { categoryId, name, description, isActive } = req.body;

        const subcategory = await updateSubcategoryService(subcategoryId, {
            categoryId,
            name,
            description,
            isActive,
        });

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Subcategory updated successfully",
            subcategory,
        });
    } catch (error) {
        const status = error.message.includes("not found")
            ? HttpStatus.NOT_FOUND
            : HttpStatus.BAD_REQUEST;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//-------------------------------------------------------------------------------------------
//Soft Delete Subcategory
//------------------------

const softDeleteSubcategoryController = async (req, res) => {
    try {
        const { subcategoryId } = req.params;
        const subcategory = await softDeleteSubcategoryService(subcategoryId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Subcategory deactivated successfully",
            subcategory,
        });
    } catch (error) {
        const status =
            error.message === "Subcategory not found"
                ? HttpStatus.NOT_FOUND
                : HttpStatus.INTERNAL_SERVER_ERROR;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};
//-------------------------------------------------------------------------------------------------
//Get All Subcategory
//--------------------

const getAllSubcategoriesController = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );
        const search = (req.query.search || "").trim();
        const categoryId = (req.query.categoryId || "").trim();
        const status = (req.query.status || "").trim();

        const result = await getAllSubcategoriesService(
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

//-------------------------------------------------------------
export {
    createCategoryController,
    updateCategoryController,
    softDeleteCategoryController,
    getAllCategoriesController,
    createSubcategoryController,
    updateSubcategoryController,
    softDeleteSubcategoryController,
    getAllSubcategoriesController,
};
