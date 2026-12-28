import PDFDocument from "pdfkit";
import {
    getCheckoutSummaryService,
    placeOrderService,
    placeWalletOrderService,
    createRazorpayOrderService,
    verifyRazorpayPaymentService,
    getUserOrdersService,
    getUserOrderDetailsService,
    cancelOrderService,
    cancelOrderItemService,
    returnOrderService,
} from "../services/orderService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const getCheckoutSummaryController = async (req, res) => {
    try {
        const rawIds = req.query.cartItemIds;
        const cartItemIds = rawIds ? rawIds.split(",").filter(Boolean) : [];

        const data = await getCheckoutSummaryService(req.user._id, cartItemIds);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

export const placeOrderController = async (req, res) => {
    try {
        const { addressId, cartItemIds, couponCode } = req.body;
        const order = await placeOrderService(
            req.user._id,
            addressId,
            cartItemIds,
            null,
            couponCode
        );

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Order placed successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Create Razorpay order
export const createRazorpayOrderController = async (req, res) => {
    try {
        const { addressId, cartItemIds, couponCode } = req.body;
        const data = await createRazorpayOrderService(
            req.user._id,
            addressId,
            cartItemIds,
            couponCode
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Razorpay order created successfully",
            ...data,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to create Razorpay order",
        });
    }
};

// Verify Razorpay payment and place order
export const verifyRazorpayPaymentController = async (req, res) => {
    try {
        const order = await verifyRazorpayPaymentService(
            req.user._id,
            req.body
        );

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Payment verified and order placed successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Payment verification failed",
        });
    }
};

// Place order using wallet balance
export const placeWalletOrderController = async (req, res) => {
    try {
        const { addressId, cartItemIds, couponCode } = req.body;
        const order = await placeWalletOrderService(
            req.user._id,
            addressId,
            cartItemIds,
            couponCode
        );

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Order placed using wallet successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to place wallet order",
        });
    }
};

// User's Orders list & Search
export const getUserOrdersController = async (req, res) => {
    try {
        const search = req.query.search || "";
        const orders = await getUserOrdersService(req.user._id, search);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            orders,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Details of an order
export const getUserOrderDetailsController = async (req, res) => {
    try {
        const order = await getUserOrderDetailsService(
            req.user._id,
            req.params.orderId
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Cancel all Product from Order
export const cancelOrderController = async (req, res) => {
    try {
        const { reason, items } = req.body;
        const order = await cancelOrderService(
            req.user._id,
            req.params.orderId,
            reason,
            items
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Order cancelled successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Cancel One Prodect from Order
export const cancelOrderItemController = async (req, res) => {
    try {
        const { reason } = req.body;
        const order = await cancelOrderItemService(
            req.user._id,
            req.params.orderId,
            req.params.orderItemId,
            reason
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Item cancelled successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// Return Delivered Order
export const returnOrderController = async (req, res) => {
    try {
        const { reason, items } = req.body;
        const order = await returnOrderService(
            req.user._id,
            req.params.orderId,
            reason,
            items
        );

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Return request submitted successfully",
            order,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

// PDF Invoice and Send to Download
export const downloadInvoiceController = async (req, res) => {
    try {
        const order = await getUserOrderDetailsService(
            req.user._id,
            req.params.orderId
        );

        const doc = new PDFDocument({ margin: 50 });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=invoice-${order.orderNumber}.pdf`
        );
        doc.pipe(res);

        const pageLeft = 50;
        const tableWidth = 495;

        // Header
        doc.font("Helvetica-Bold")
            .fontSize(22)
            .fillColor("#102A43")
            .text("YUMERA", { align: "center" });
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#64748B")
            .text("THE ESSENCE OF YOU — TAX INVOICE", { align: "center" });
        doc.moveDown(0.8);
        doc.moveTo(pageLeft, doc.y)
            .lineTo(pageLeft + tableWidth, doc.y)
            .strokeColor("#CBD5E1")
            .stroke();
        doc.moveDown(1);

        // Order Info (Left) & Shipping Address (Right)
        const infoTopY = doc.y;
        doc.font("Helvetica-Bold")
            .fontSize(10)
            .fillColor("#102A43")
            .text("ORDER DETAILS", pageLeft, infoTopY);
        doc.font("Helvetica")
            .fontSize(9.5)
            .fillColor("#1E293B")
            .text(`Order ID: #${order.orderNumber}`, pageLeft, infoTopY + 16)
            .text(
                `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
                pageLeft,
                infoTopY + 31
            )
            .text(
                `Payment Method: ${order.paymentMethod}`,
                pageLeft,
                infoTopY + 46
            )
            .text(
                `Order Status: ${order.status.toUpperCase()}`,
                pageLeft,
                infoTopY + 61
            );

        const addr = order.shippingAddress;
        const addrX = 315;
        doc.font("Helvetica-Bold")
            .fontSize(10)
            .fillColor("#102A43")
            .text("SHIPPING ADDRESS", addrX, infoTopY);
        doc.font("Helvetica")
            .fontSize(9.5)
            .fillColor("#1E293B")
            .text(addr.fullName, addrX, infoTopY + 16, { width: 230 })
            .text(
                `${addr.addressLine}, ${addr.city}, ${addr.state} - ${addr.pincode}`,
                addrX,
                infoTopY + 31,
                { width: 230 }
            )
            .text(`Phone: ${addr.phone}`, addrX, infoTopY + 61, { width: 230 });

        // Order Items Table
        let currentY = infoTopY + 95;
        const rowHeaderHeight = 26;

        doc.rect(pageLeft, currentY, tableWidth, rowHeaderHeight).fill(
            "#102A43"
        );
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#FFFFFF");
        doc.text("#", pageLeft + 8, currentY + 8, { width: 20 });
        doc.text("PRODUCT", pageLeft + 30, currentY + 8, { width: 175 });
        doc.text("SIZE", pageLeft + 210, currentY + 8, { width: 45 });
        doc.text("QTY", pageLeft + 258, currentY + 8, {
            width: 35,
            align: "center",
        });
        doc.text("PRICE", pageLeft + 298, currentY + 8, {
            width: 55,
            align: "right",
        });
        doc.text("STATUS", pageLeft + 360, currentY + 8, {
            width: 65,
            align: "center",
        });
        doc.text("TOTAL", pageLeft + 430, currentY + 8, {
            width: 57,
            align: "right",
        });

        currentY += rowHeaderHeight;

        order.items.forEach((item, index) => {
            const lineTotal = item.price * item.quantity;
            const nameHeight = doc
                .font("Helvetica")
                .fontSize(9)
                .heightOfString(item.name, { width: 175 });
            const rowHeight = Math.max(26, nameHeight + 14);

            if (currentY + rowHeight > 700) {
                doc.addPage();
                currentY = 50;
            }

            if (index % 2 === 1) {
                doc.rect(pageLeft, currentY, tableWidth, rowHeight).fill(
                    "#F8FAFC"
                );
            }
            doc.rect(pageLeft, currentY, tableWidth, rowHeight)
                .strokeColor("#E2E8F0")
                .stroke();

            doc.font("Helvetica").fontSize(9).fillColor("#1E293B");
            doc.text(`${index + 1}`, pageLeft + 8, currentY + 8, { width: 20 });
            doc.text(item.name, pageLeft + 30, currentY + 8, { width: 175 });
            doc.text(item.size || "-", pageLeft + 210, currentY + 8, {
                width: 45,
            });
            doc.text(`${item.quantity}`, pageLeft + 258, currentY + 8, {
                width: 35,
                align: "center",
            });
            doc.text(`Rs.${item.price}`, pageLeft + 298, currentY + 8, {
                width: 55,
                align: "right",
            });
            doc.text(item.status.toUpperCase(), pageLeft + 360, currentY + 8, {
                width: 65,
                align: "center",
            });
            doc.font("Helvetica-Bold").text(
                `Rs.${lineTotal}`,
                pageLeft + 430,
                currentY + 8,
                { width: 57, align: "right" }
            );

            currentY += rowHeight;
        });

        // Payment Summary Table (Right-aligned)
        currentY += 18;
        if (currentY + 130 > 750) {
            doc.addPage();
            currentY = 50;
        }

        const summaryX = 315;
        const summaryWidth = 230;
        const summaryRows = [
            ["Original Price (Subtotal)", `Rs.${order.subtotal}`],
        ];
        if (order.discount > 0) {
            summaryRows.push(["Offer Discount", `-Rs.${order.discount}`]);
        }
        summaryRows.push(["Tax (GST)", `Rs.${order.taxAmount || 0}`]);
        summaryRows.push([
            "Shipping",
            order.shippingFee === 0 ? "FREE" : `Rs.${order.shippingFee}`,
        ]);

        summaryRows.forEach(([label, value]) => {
            doc.rect(summaryX, currentY, summaryWidth, 22)
                .strokeColor("#E2E8F0")
                .stroke();
            doc.font("Helvetica")
                .fontSize(9.5)
                .fillColor("#475569")
                .text(label, summaryX + 10, currentY + 6, { width: 130 });
            doc.font("Helvetica")
                .fontSize(9.5)
                .fillColor("#1E293B")
                .text(value, summaryX + 145, currentY + 6, {
                    width: 75,
                    align: "right",
                });
            currentY += 22;
        });

        doc.rect(summaryX, currentY, summaryWidth, 26).fill("#102A43");
        doc.font("Helvetica-Bold")
            .fontSize(10.5)
            .fillColor("#FFFFFF")
            .text("Grand Total", summaryX + 10, currentY + 7, { width: 130 });
        doc.text(`Rs.${order.total}`, summaryX + 145, currentY + 7, {
            width: 75,
            align: "right",
        });

        doc.font("Helvetica")
            .fontSize(9.5)
            .fillColor("#64748B")
            .text(
                "Thank you for shopping with YUMERA.",
                pageLeft,
                currentY + 48,
                { width: tableWidth, align: "center" }
            );

        doc.end();
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Unable to generate invoice",
        });
    }
};
