import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";

import connectDB from "./config/db.js";
import authRoutes from "./features/authentication/routes/authRoutes.js";
import adminAuthRoutes from "./features/admin/adminRoutes/adminAuthRoutes.js";

import adminUserRoutes from "./features/admin/adminRoutes/adminUserRoutes.js";
import userRoutes from "./features/user/userRoutes/userRoutes.js";
import categoryRoutes from "./features/category/routes/categoryRoutes.js";
import HttpStatus from "./utils/httpStatus.js";
import adminProductRoutes from "./features/product/routes/adminProductRoutes.js";
import shopRoutes from "./features/product/routes/shopRoutes.js";
import wishlistRoutes from "./features/cart/routes/wishlistRoutes.js";
import cartRoutes from "./features/cart/routes/cartRoutes.js";
import orderRoutes from "./features/order/routes/orderRoutes.js";
import adminOrderRoutes from "./features/order/routes/adminOrderRoutes.js";
import adminInventoryRoutes from "./features/product/routes/adminInventoryRoutes.js";
import reviewRoutes from "./features/review/routes/reviewRoutes.js";
import walletRoutes from "./features/wallet/routes/walletRoutes.js";
import couponRoutes from "./features/coupon/routes/couponRoutes.js";
import adminCouponRoutes from "./features/coupon/routes/adminCouponRoutes.js";
import adminOfferRoutes from "./features/offer/routes/adminOfferRoutes.js";
import referralRoutes from "./features/offer/routes/referralRoutes.js";
import adminReportRoutes from "./features/report/routes/adminReportRoutes.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim());

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminAuthRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/categories", categoryRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/products", shopRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/inventory", adminInventoryRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/admin/coupons", adminCouponRoutes);
app.use("/api/admin/offers", adminOfferRoutes);
app.use("/api/referrals", referralRoutes);
app.use("/api/admin/reports", adminReportRoutes);

app.use("/api/user", userRoutes);

app.get("/", (req, res) => {
    res.status(HttpStatus.OK).json({
        success: true,
        message: "YUMERA Backend is Running",
    });
});

app.use((req, res) => {
    res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`,
    });
});

app.use((err, req, res, next) => {
    const statusCode = err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
