import express from "express";
import adminAuthMiddleware from "../../admin/adminMiddleware/adminAuthMiddleware.js";
import {
    getSalesReportController,
    downloadSalesPdfController,
    downloadSalesExcelController,
} from "../controllers/salesReportController.js";
import {
    getAdminDashboardController,
    downloadLedgerPdfController,
} from "../controllers/dashboardController.js";

const router = express.Router();

router.use(adminAuthMiddleware);

router
    .get("/dashboard", getAdminDashboardController)
    .get("/ledger/pdf", downloadLedgerPdfController)
    .get("/sales", getSalesReportController)
    .get("/sales/pdf", downloadSalesPdfController)
    .get("/sales/excel", downloadSalesExcelController);

export default router;
