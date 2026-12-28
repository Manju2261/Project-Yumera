import jwt from "jsonwebtoken";
import User from "../models/User.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { ErrorMessage } from "../../../utils/messages.js";

const authMiddleware = async (req, res, next) => {
    const accessToken = req.cookies?.accessToken;

    if (!accessToken) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: ErrorMessage.UNAUTHORIZED,
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
    } catch (error) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: ErrorMessage.INVALID_TOKEN,
        });
    }

    if (!decoded.id) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: "Invalid authentication token.",
        });
    }

    try {
        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(HttpStatus.UNAUTHORIZED).json({
                success: false,
                message: ErrorMessage.USER_NOT_FOUND,
            });
        }

        if (user.isBlocked) {
            return res.status(HttpStatus.FORBIDDEN).json({
                success: false,
                message:
                    "Your account has been blocked. Please contact support.",
            });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

export default authMiddleware;
