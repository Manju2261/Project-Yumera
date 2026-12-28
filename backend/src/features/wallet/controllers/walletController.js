import {
    getWalletService,
    createWalletTopupOrderService,
    verifyWalletTopupService,
} from "../services/walletService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const getWalletController = async (req, res) => {
    try {
        const walletData = await getWalletService(req.user._id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...walletData,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

export const createWalletTopupController = async (req, res) => {
    try {
        const data = await createWalletTopupOrderService(
            req.user._id,
            req.body.amount
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Wallet top-up order created",
            ...data,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to initiate wallet top-up",
        });
    }
};

export const verifyWalletTopupController = async (req, res) => {
    try {
        const walletData = await verifyWalletTopupService(
            req.user._id,
            req.body
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Money added to wallet successfully",
            ...walletData,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Wallet top-up verification failed",
        });
    }
};
