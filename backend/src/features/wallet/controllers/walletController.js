import { getWalletService } from "../services/walletService.js"
import HttpStatus from "../../../utils/httpStatus.js"
import { SuccessMessage, ErrorMessage } from "../../../utils/messages.js"

export const getWalletController = async (req, res) => {
    try {
        const walletData = await getWalletService(req.user._id)
        return res.status(HttpStatus.OK).json({
            success: true,
            message: SuccessMessage.DATA_FETCHED,
            ...walletData,
        })
    } catch (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: err.message || ErrorMessage.INTERNAL_SERVER_ERROR,
        })
    }
}