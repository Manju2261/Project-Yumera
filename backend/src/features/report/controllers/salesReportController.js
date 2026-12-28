import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import { getSalesReportService } from "../services/salesReportService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage } from "../../../utils/messages.js";

// JSON Sales Report
export const getSalesReportController = async (req, res) => {
    try {
        const {
            filterType = "daily",
            startDate,
            endDate,
            search = "",
        } = req.query;
        const report = await getSalesReportService({
            filterType,
            startDate,
            endDate,
            search,
        });

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...report,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to load sales report",
        });
    }
};

// Download Sales Report as PDF
export const downloadSalesPdfController = async (req, res) => {
    try {
        const { filterType = "daily", startDate, endDate } = req.query;
        const report = await getSalesReportService({
            filterType,
            startDate,
            endDate,
        });

        const doc = new PDFDocument({ margin: 40 });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=sales-report-${filterType}.pdf`
        );
        doc.pipe(res);

        // Title
        doc.font("Helvetica-Bold")
            .fontSize(18)
            .fillColor("#0F172A")
            .text("YUMERA - SALES REPORT", { align: "center" });
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#64748B")
            .text(
                `Filter: ${filterType.toUpperCase()} | Period: ${new Date(report.startDate).toLocaleDateString("en-IN")} to ${new Date(report.endDate).toLocaleDateString("en-IN")}`,
                { align: "center" }
            );
        doc.moveDown(1);

        // Summary Box
        const { summary } = report;
        doc.font("Helvetica-Bold")
            .fontSize(11)
            .fillColor("#0F172A")
            .text("SUMMARY");
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#1E293B")
            .text(`Overall Sales Count: ${summary.totalSalesCount}`)
            .text(`Overall Order Amount: Rs.${summary.totalOrderAmount}`)
            .text(`Offer Discount: Rs.${summary.totalOfferDiscount}`)
            .text(`Coupon Discount: Rs.${summary.totalCouponDiscount}`)
            .text(`Total Discount Deduction: Rs.${summary.totalDiscount}`);
        doc.moveDown(1);

        // Table Header
        let y = doc.y;
        doc.rect(40, y, 515, 22).fill("#0F172A");
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#FFFFFF");
        doc.text("ORDER ID", 46, y + 6, { width: 95 });
        doc.text("DATE", 145, y + 6, { width: 70 });
        doc.text("CUSTOMER", 220, y + 6, { width: 105 });
        doc.text("PAYMENT", 330, y + 6, { width: 65 });
        doc.text("DISCOUNT", 400, y + 6, { width: 65, align: "right" });
        doc.text("TOTAL", 470, y + 6, { width: 78, align: "right" });
        y += 22;

        // Table Rows
        report.orders.forEach((order, index) => {
            if (y > 740) {
                doc.addPage();
                y = 40;
            }
            if (index % 2 === 1) {
                doc.rect(40, y, 515, 20).fill("#F8FAFC");
            }
            doc.rect(40, y, 515, 20).strokeColor("#E2E8F0").stroke();

            const totalDiscount =
                (order.discount || 0) + (order.couponDiscount || 0);
            doc.font("Helvetica").fontSize(8.5).fillColor("#1E293B");
            doc.text(`#${order.orderNumber}`, 46, y + 6, { width: 95 });
            doc.text(
                new Date(order.createdAt).toLocaleDateString("en-IN"),
                145,
                y + 6,
                { width: 70 }
            );
            doc.text(order.userId?.name || "Customer", 220, y + 6, {
                width: 105,
            });
            doc.text(order.paymentMethod, 330, y + 6, { width: 65 });
            doc.text(`Rs.${totalDiscount}`, 400, y + 6, {
                width: 65,
                align: "right",
            });
            doc.text(`Rs.${order.total}`, 470, y + 6, {
                width: 78,
                align: "right",
            });
            y += 20;
        });

        doc.end();
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to generate PDF report",
        });
    }
};

// Download Sales Report as Excel (.xlsx)
export const downloadSalesExcelController = async (req, res) => {
    try {
        const { filterType = "daily", startDate, endDate } = req.query;
        const report = await getSalesReportService({
            filterType,
            startDate,
            endDate,
        });

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Sales Report");

        sheet.columns = [
            { header: "Order Number", key: "orderNumber", width: 18 },
            { header: "Date", key: "date", width: 14 },
            { header: "Customer", key: "customer", width: 22 },
            { header: "Payment Method", key: "paymentMethod", width: 16 },
            { header: "Subtotal (Rs)", key: "subtotal", width: 14 },
            { header: "Offer Discount (Rs)", key: "offerDiscount", width: 18 },
            { header: "Coupon Code", key: "couponCode", width: 14 },
            {
                header: "Coupon Discount (Rs)",
                key: "couponDiscount",
                width: 20,
            },
            { header: "Total (Rs)", key: "total", width: 14 },
        ];

        // Bold header row
        sheet.getRow(1).font = { bold: true };

        report.orders.forEach((order) => {
            sheet.addRow({
                orderNumber: `#${order.orderNumber}`,
                date: new Date(order.createdAt).toLocaleDateString("en-IN"),
                customer: order.userId?.name || "Customer",
                paymentMethod: order.paymentMethod,
                subtotal: order.subtotal || 0,
                offerDiscount: order.discount || 0,
                couponCode: order.couponCode || "-",
                couponDiscount: order.couponDiscount || 0,
                total: order.total || 0,
            });
        });

        // Add summary rows at the bottom
        sheet.addRow({});
        sheet.addRow({
            orderNumber: "TOTALS",
            date: `${report.summary.totalSalesCount} Orders`,
            offerDiscount: report.summary.totalOfferDiscount,
            couponDiscount: report.summary.totalCouponDiscount,
            total: report.summary.totalOrderAmount,
        }).font = { bold: true };

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=sales-report-${filterType}.xlsx`
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to generate Excel report",
        });
    }
};
