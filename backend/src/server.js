import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";

import connectDB from "./config/db.js";
import authRoutes from "./features/authentication/routes/authRoutes.js";
import adminAuthRoutes from "./features/admin/adminRoutes/adminAuthRoutes.js";
import adminUserRoutes from "./features/admin/adminRoutes/adminUserRoutes.js";
import userRoutes from "./features/user/userRoutes/userRoutes.js";
import HttpStatus from "./utils/httpStatus.js";

const app = express();
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))
app.use(express.json());
app.use(cookieParser())
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminAuthRoutes)
app.use("/api/admin/users", adminUserRoutes)

app.use("/api/user", userRoutes);

app.get("/", (req, res) => {
    res.status(HttpStatus.OK).json({
        success: true,
        message: "YUMERA Backend is Running",
    });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
