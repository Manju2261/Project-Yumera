import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    createCategoryController,
    updateCategoryController,
    softDeleteCategoryController,
    getAllCategoriesController,
    createSubcategoryController,
    updateSubcategoryController,
    softDeleteSubcategoryController,
    getAllSubcategoriesController,
} from "../controllers/categoryController.js";

const router = express.Router();

//Protected
//-------------
router.use(adminAuthMiddleware);

//Subcategory
router
    .get("/subcategories", getAllSubcategoriesController)
    .post("/subcategories", createSubcategoryController)
    .patch("/subcategories/:subcategoryId", updateSubcategoryController)
    .patch(
        "/subcategories/:subcategoryId/delete",
        softDeleteSubcategoryController
    );

//Category
router
    .get("/", getAllCategoriesController)
    .post("/", createCategoryController)
    .patch("/:categoryId", updateCategoryController)
    .patch("/:categoryId/delete", softDeleteCategoryController);

export default router;
