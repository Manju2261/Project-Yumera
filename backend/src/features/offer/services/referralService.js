import crypto from "crypto";
import User from "../../authentication/models/User.js";
import Order from "../../order/models/Order.js";
import { creditWalletService } from "../../wallet/services/walletService.js";

const REFERRER_BONUS = 200;
const NEW_USER_BONUS = 100;
const MAX_REFERRAL_LIMIT = 20;
const RETURN_WINDOW_DAYS = 2;

const generateReferralCode = () => {
    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `YUM-${randomPart}`;
};

// Check if the user's first delivered order has passed the return window and credit both wallets
export const processPendingReferralRewardService = async (userId) => {
    const user = await User.findById(userId);
    if (!user || !user.referredBy || user.referralRewarded) {
        return false;
    }

    const returnCutoffDate = new Date(
        Date.now() - RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000
    );

    const eligibleOrder = await Order.findOne({
        userId: user._id,
        status: "delivered",
        deliveredAt: { $ne: null, $lte: returnCutoffDate },
    }).lean();

    if (!eligibleOrder) {
        return false;
    }

    const referrer = await User.findById(user.referredBy);
    user.referralRewarded = true;
    await user.save();

    if (referrer) {
        await creditWalletService(
            referrer._id,
            REFERRER_BONUS,
            `Referral bonus for inviting ${user.name || "a friend"}`
        );
    }

    await creditWalletService(
        user._id,
        NEW_USER_BONUS,
        `Welcome referral bonus from ${referrer?.name || "a friend"}`
    );

    return true;
};

// Get (or create) the logged-in user's referral code and shareable URL
export const getMyReferralService = async (userId) => {
    await processPendingReferralRewardService(userId);

    const user = await User.findById(userId);
    if (!user) {
        throw new Error("User not found");
    }

    if (!user.referralCode) {
        let code = generateReferralCode();
        while (await User.findOne({ referralCode: code })) {
            code = generateReferralCode();
        }
        user.referralCode = code;
        await user.save();
    }

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const referralLink = `${clientUrl}/signup?ref=${user.referralCode}`;

    const referredCount = await User.countDocuments({ referredBy: user._id });

    return {
        referralCode: user.referralCode,
        referralLink,
        referredCount,
        maxReferralLimit: MAX_REFERRAL_LIMIT,
        returnWindowDays: RETURN_WINDOW_DAYS,
        referrerBonus: REFERRER_BONUS,
        newUserBonus: NEW_USER_BONUS,
        alreadyLinkedReferral: Boolean(user.referredBy),
        alreadyUsedReferral: Boolean(user.referralRewarded),
    };
};

// Link a friend's referral code (reward unlocks after first purchase + return period)
export const applyReferralCodeService = async (userId, codeInput) => {
    const cleanCode = String(codeInput || "")
        .trim()
        .toUpperCase();
    if (!cleanCode) {
        throw new Error("Please enter a referral code");
    }

    const currentUser = await User.findById(userId);
    if (!currentUser) {
        throw new Error("User not found");
    }

    if (currentUser.referralRewarded || currentUser.referredBy) {
        throw new Error("You have already linked a referral code");
    }

    const referrer = await User.findOne({ referralCode: cleanCode });
    if (!referrer) {
        throw new Error("Invalid referral code");
    }

    if (referrer._id.toString() === currentUser._id.toString()) {
        throw new Error("You cannot use your own referral code");
    }

    const referrerCount = await User.countDocuments({
        referredBy: referrer._id,
    });
    if (referrerCount >= MAX_REFERRAL_LIMIT) {
        throw new Error(
            `This referral code has reached its limit of ${MAX_REFERRAL_LIMIT} referrals`
        );
    }

    currentUser.referredBy = referrer._id;
    await currentUser.save();

    return {
        message: `Referral code linked! ₹${NEW_USER_BONUS} will be credited after your first order completes the ${RETURN_WINDOW_DAYS}-day return period.`,
    };
};
