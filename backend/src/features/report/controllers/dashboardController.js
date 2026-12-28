import PDFDocument from "pdfkit";
import {
    getAdminDashboardService,
    getLedgerEntriesService,
} from "../services/dashboardService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage } from "../../../utils/messages.js";

export const getAdminDashboardController = async (req, res) => {
    try {
        const chartFilter = req.query.chartFilter || "yearly";
        const data = await getAdminDashboardService(chartFilter);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to load dashboard",
        });
    }
};

export const downloadLedgerPdfController = async (req, res) => {
    try {
        const { entries, closingBalance } = await getLedgerEntriesService();

        const doc = new PDFDocument({ margin: 40 });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=yumera-ledger-book.pdf"
        );
        doc.pipe(res);

        doc.font("Helvetica-Bold")
            .fontSize(18)
            .fillColor("#0F172A")
            .text("YUMERA - LEDGER BOOK", { align: "center" });
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#64748B")
            .text(
                `Generated on ${new Date().toLocaleDateString("en-IN")} | Closing Balance: Rs.${closingBalance}`,
                { align: "center" }
            );
        doc.moveDown(1.2);

        let y = doc.y;
        doc.rect(40, y, 515, 22).fill("#0F172A");
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#FFFFFF");
        doc.text("DATE", 48, y + 6, { width: 75 });
        doc.text("PARTICULARS", 128, y + 6, { width: 215 });
        doc.text("TYPE", 348, y + 6, { width: 55 });
        doc.text("AMOUNT", 408, y + 6, { width: 65, align: "right" });
        doc.text("BALANCE", 478, y + 6, { width: 70, align: "right" });
        y += 22;

        entries.forEach((entry, index) => {
            if (y > 740) {
                doc.addPage();
                y = 40;
            }
            if (index % 2 === 1) {
                doc.rect(40, y, 515, 20).fill("#F8FAFC");
            }
            doc.rect(40, y, 515, 20).strokeColor("#E2E8F0").stroke();

            doc.font("Helvetica").fontSize(8.5).fillColor("#1E293B");
            doc.text(
                new Date(entry.date).toLocaleDateString("en-IN"),
                48,
                y + 6,
                { width: 75 }
            );
            doc.text(entry.particulars, 128, y + 6, { width: 215 });
            doc.text(entry.type, 348, y + 6, { width: 55 });
            doc.text(`Rs.${entry.amount}`, 408, y + 6, {
                width: 65,
                align: "right",
            });
            doc.text(`Rs.${entry.balance}`, 478, y + 6, {
                width: 70,
                align: "right",
            });
            y += 20;
        });

        doc.end();
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to generate Ledger Book PDF",
        });
    }
};
