import jwt from "jsonwebtoken";
import User from "../../authentication/models/User.js";
import HttpStatus from "../../../utils/httpStatus.js";

const adminAuthMiddleware = async (req, res, next) => {
    const adminAccessToken = req.cookies?.adminAccessToken;
    if (!adminAccessToken) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: "Admin authentication required. Please login.",
        });
    }
    try {
        const decoded = jwt.verify(
            adminAccessToken,
            process.env.ADMIN_ACCESS_TOKEN_SECRET
        );

        if (decoded.role !== "admin") {
            return res.status(HttpStatus.FORBIDDEN).json({
                success: false,
                message: "Access denied. Admin privileges required.",
            });
        }

        const admin = await User.findOne({
            _id: decoded.id,
            role: "admin",
        }).select("-password");

        if (!admin) {
            return res.status(HttpStatus.FORBIDDEN).json({
                success: false,
                message: "Access denied. Admin privileges required.",
            });
        }

        if (admin.isBlocked) {
            return res.status(HttpStatus.FORBIDDEN).json({
                success: false,
                message: "Admin account is blocked.",
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: "Invalid or expired admin session.",
        });
    }
};

export default adminAuthMiddleware;
