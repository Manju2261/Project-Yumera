import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";

//.....................................................................................
//1. CATEGORY SERVICES (Men / Women)
//.....................................................................................

//Create Category
//---------------

const validateCategoryName = (name) => {
    const trimmed = (name || "").trim();
    if (!trimmed) throw new Error("Name cannot be empty");
    if (trimmed.length < 3)
        throw new Error("Name must be at least 3 characters");
    if (trimmed.length > 20)
        throw new Error("Name cannot exceed 20 characters");
    if (!/^[A-Za-z\s&]+$/.test(trimmed))
        throw new Error("Name should contain only letters and &");
    return trimmed;
};

const createCategoryService = async (name, isActive = true) => {
    const trimmedName = validateCategoryName(name);
    const existing = await Category.findOne({
        name: { $regex: `^${trimmedName}$`, $options: "i" },
    });

    if (existing) {
        throw new Error("Category already exists");
    }

    return await Category.create({ name: trimmedName, isActive });
};
//------------------------------------------------------------------------------
//Update Category
//-----------------

const updateCategoryService = async (categoryId, { name, isActive }) => {
    const category = await Category.findById(categoryId);
    if (!category) {
        throw new Error("Category not found");
    }

    if (name !== undefined) {
        const trimmedName = validateCategoryName(name);
        const duplicate = await Category.findOne({
            _id: { $ne: categoryId },
            name: { $regex: `^${trimmedName}$`, $options: "i" },
        });

        if (duplicate) {
            throw new Error("Category name already exists");
        }
        category.name = trimmedName;
    }
    if (isActive !== undefined) {
        category.isActive = isActive;
    }
    return await category.save();
};

//-------------------------------------------------------------------------
//Soft Delete (set isActive: false)
//---------------------------------

const softDeleteCategoryService = async (categoryId) => {
    const category = await Category.findByIdAndUpdate(
        categoryId,
        { isActive: false },
        { returnDocument: "after" }
    );

    if (!category) {
        throw new Error("Category not found");
    }
    return category;
};

//------------------------------------------------------------------
//Get All Category
//----------------

const getAllCategoriesService = async (page = 1, limit = 10, search = "") => {
    const skip = (page - 1) * limit;
    const filter = search ? { name: { $regex: search, $options: "i" } } : {};

    const [categories, totalCategories] = await Promise.all([
        Category.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Category.countDocuments(filter),
    ]);

    return {
        categories,
        pagination: {
            currentPage: page,
            totalPages: Math.ceil(totalCategories / limit),
            totalCategories,
            limit,
        },
    };
};

//...................................................................................
//Create SubCategory
//------------------

const createSubcategoryService = async ({
    categoryId,
    name,
    description,
    isActive = true,
}) => {
    const category = await Category.findById(categoryId);
    if (!category) {
        throw new Error("Parent category not found");
    }

    const trimmedName = name.trim();
    const existing = await Subcategory.findOne({
        categoryId,
        name: { $regex: `^${trimmedName}$`, $options: "i" },
    });

    if (existing) {
        throw new Error("Subcategory already exists in this category");
    }

    return await Subcategory.create({
        categoryId,
        name: trimmedName,
        description: description ? description.trim() : "",
        isActive,
    });
};

//----------------------------------------------------------------
//Update SubCategory
//------------------

const updateSubcategoryService = async (
    subcategoryId,
    { categoryId, name, description, isActive }
) => {
    const subcategory = await Subcategory.findById(subcategoryId);
    if (!subcategory) {
        throw new Error("Subcategory not found");
    }

    const targetCategoryId = categoryId || subcategory.categoryId;

    if (categoryId) {
        const category = await Category.findById(categoryId);
        if (!category) {
            throw new Error("Parent category not found");
        }
        subcategory.categoryId = categoryId;
    }

    if (name !== undefined) {
        const trimmedName = name.trim();
        const duplicate = await Subcategory.findOne({
            _id: { $ne: subcategoryId },
            categoryId: targetCategoryId,
            name: { $regex: `^${trimmedName}$`, $options: "i" },
        });
        if (duplicate) {
            throw new Error("Subcategory name already exists in this category");
        }
        subcategory.name = trimmedName;
    }

    if (description !== undefined) {
        subcategory.description = description.trim();
    }

    if (isActive !== undefined) {
        subcategory.isActive = isActive;
    }

    return await subcategory.save();
};
//-------------------------------------------------------------------------------------
// Soft Delete (sets isActive: false)
//------------------------------------

const softDeleteSubcategoryService = async (subcategoryId) => {
    const subcategory = await Subcategory.findByIdAndUpdate(
        subcategoryId,
        { isActive: false },
        { returnDocument: "after" }
    );

    if (!subcategory) {
        throw new Error("Subcategory not found");
    }

    return subcategory;
};
//------------------------------------------------------------------
//Get SubCattegory
//----------------

const getAllSubcategoriesService = async (
    page = 1,
    limit = 5,
    search = "",
    categoryId = "",
    status = ""
) => {
    const skip = (page - 1) * limit;
    const filter = {};

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
        ];
    }

    if (categoryId) {
        filter.categoryId = categoryId;
    }

    if (status === "active") {
        filter.isActive = true;
    } else if (status === "inactive") {
        filter.isActive = false;
    }

    const [subcategories, totalSubcategories] = await Promise.all([
        Subcategory.find(filter)
            .populate("categoryId", "name isActive")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Subcategory.countDocuments(filter),
    ]);

    return {
        subcategories,
        pagination: {
            currentPage: page,
            totalPages: Math.ceil(totalSubcategories / limit),
            totalSubcategories,
            limit,
        },
    };
};

//-----------------------------------------------------------------
export {
    createCategoryService,
    updateCategoryService,
    softDeleteCategoryService,
    getAllCategoriesService,
    createSubcategoryService,
    updateSubcategoryService,
    softDeleteSubcategoryService,
    getAllSubcategoriesService,
};
