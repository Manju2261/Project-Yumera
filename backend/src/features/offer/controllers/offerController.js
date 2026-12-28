import {
    adminGetOffersService,
    adminCreateOfferService,
    adminToggleOfferService,
    adminDeleteOfferService,
} from "../services/offerService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js";

export const adminGetOffersController = async (req, res) => {
    try {
        const offers = await adminGetOffersService();
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            offers,
        });
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        });
    }
};

export const adminCreateOfferController = async (req, res) => {
    try {
        const offer = await adminCreateOfferService(req.body);
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Offer created successfully",
            offer,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to create offer",
        });
    }
};

export const adminToggleOfferController = async (req, res) => {
    try {
        const offer = await adminToggleOfferService(req.params.offerId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: `Offer ${offer.isActive ? "activated" : "deactivated"} successfully`,
            offer,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to update offer",
        });
    }
};

export const adminDeleteOfferController = async (req, res) => {
    try {
        await adminDeleteOfferService(req.params.offerId);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Offer deleted successfully",
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Failed to delete offer",
        });
    }
};
