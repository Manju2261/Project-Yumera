import {
    getMyReferralService,
    applyReferralCodeService,
} from "../services/referralService.js";
import HttpStatus from "../../../utils/httpStatus.js";
import { SuccessMessage } from "../../../utils/messages.js";

export const getMyReferralController = async (req, res) => {
    try {
        const data = await getMyReferralService(req.user._id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...data,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Unable to fetch referral details",
        });
    }
};

export const applyReferralCodeController = async (req, res) => {
    try {
        const { referralCode } = req.body;
        const result = await applyReferralCodeService(
            req.user._id,
            referralCode
        );
        return res.status(HttpStatus.OK).json({
            success: true,
            ...result,
        });
    } catch (err) {
        return res.status(HttpStatus.BAD_REQUEST).json({
            success: false,
            message: err.message || "Unable to apply referral code",
        });
    }
};
