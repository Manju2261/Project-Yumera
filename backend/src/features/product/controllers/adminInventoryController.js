import {
    adminGetInventoryService,
    adminUpdateVariantStockService,
} from "../services/adminInventoryService.js";
import HttpStatus from "../../../utils/httpStatus.js";

// 1. Inventory List കാണാൻ
export const adminGetInventoryController = async (req, res) => {
    try {
        const { page, limit, search, stockFilter } = req.query;
        const result = await adminGetInventoryService({
            page,
            limit,
            search,
            stockFilter,
        });

        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || "Failed to fetch inventory",
        });
    }
};

// 2. Variant Stock Update ചെയ്യാൻ
export const adminUpdateVariantStockController = async (req, res) => {
    try {
        const { variantId } = req.params;
        const { stock } = req.body;

        const variant = await adminUpdateVariantStockService(variantId, stock);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Stock updated successfully",
            variant,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to update stock",
        });
    }
};
