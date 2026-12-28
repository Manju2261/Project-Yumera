import {
    adminBlockUserService,
    adminUnblockUserService,
    adminGetAllUsersService,
} from "../adminServices/adminUserService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage } from "../../../utils/messages.js";

//--------------------------------------------------------
// Blocking a user.

const adminBlockUserController = async (req, res) => {
    try {
        const user = await adminBlockUserService(req.params.userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.USER_BLOCKED,
            user,
        });
    } catch (error) {
        return res.status(HttpStatus.NOT_FOUND).json({
            success: false,
            message: error.message,
        });
    }
};

//--------------------------------------------------------
// Unblocking a user.

const adminUnblockUserController = async (req, res) => {
    try {
        const user = await adminUnblockUserService(req.params.userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.USER_UNBLOCKED,
            user,
        });
    } catch (error) {
        return res.status(HttpStatus.NOT_FOUND).json({
            success: false,
            message: error.message,
        });
    }
};

//--------------------------------------------------------
// Fetching users with pagination and search.

const adminGetAllUsersController = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );
        const search = (req.query.search || "").trim();

        const result = await adminGetAllUsersService(page, limit, search);

        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Failed to fetch users",
        });
    }
};

//--------------------------------------------------------

export {
    adminBlockUserController,
    adminUnblockUserController,
    adminGetAllUsersController,
};
