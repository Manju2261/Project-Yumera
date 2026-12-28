import crypto from "crypto";
import razorpayInstance from "../../../config/razorpay.js";
import Wallet from "../models/Wallet.js";
import User from "../../authentication/models/User.js";

// Get or Create an empty one if it doesn't exist
export const getOrCreateWallet = async (userId) => {
    let wallet = await Wallet.findOne({ userId });
    if (!wallet) {
        wallet = await Wallet.create({
            userId,
            balance: 0,
            transactions: [],
        });
    }
    return wallet;
};

// Get wallet balance + newest transactions first
export const getWalletService = async (userId) => {
    const wallet = await getOrCreateWallet(userId);
    const sortedTransactions = [...wallet.transactions].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return {
        balance: wallet.balance,
        transactions: sortedTransactions,
    };
};

// Credit - Add money to wallet (used for refunds & referral rewards)
export const creditWalletService = async (
    userId,
    amount,
    description,
    orderId = null
) => {
    const creditAmount = Math.round(Number(amount) || 0);
    if (creditAmount <= 0) {
        return null;
    }

    const wallet = await getOrCreateWallet(userId);
    wallet.balance += creditAmount;
    wallet.transactions.push({
        type: "credit",
        amount: creditAmount,
        description,
        orderId,
    });
    await wallet.save();
    return wallet;
};

// Debit - Deduct money from wallet (used when paying with wallet at checkout)
export const debitWalletService = async (
    userId,
    amount,
    description,
    orderId = null
) => {
    const debitAmount = Math.round(Number(amount) || 0);
    if (debitAmount <= 0) {
        throw new Error("Invalid wallet debit amount");
    }

    const wallet = await getOrCreateWallet(userId);
    if (wallet.balance < debitAmount) {
        throw new Error(
            `Insufficient wallet balance. Available balance is ₹${wallet.balance}`
        );
    }

    wallet.balance -= debitAmount;
    wallet.transactions.push({
        type: "debit",
        amount: debitAmount,
        description,
        orderId,
    });
    await wallet.save();
    return wallet;
};

// Create Razorpay order to add money to wallet
export const createWalletTopupOrderService = async (userId, amountInput) => {
    const amount = Math.round(Number(amountInput) || 0);
    if (amount < 10 || amount > 50000) {
        throw new Error("Please enter an amount between ₹10 and ₹50,000");
    }

    const user = await User.findById(userId).select("name email phone").lean();
    if (!user) {
        throw new Error("User not found");
    }

    const razorpayOrder = await razorpayInstance.orders.create({
        amount: amount * 100, // Razorpay uses paise
        currency: "INR",
        receipt: `wlt_${Date.now()}`,
    });

    return {
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        topupAmount: amount,
        customer: {
            name: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
        },
    };
};

// Verify Razorpay payment and credit money to wallet
export const verifyWalletTopupService = async (userId, payload) => {
    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        amount,
    } = payload;
    const topupAmount = Math.round(Number(amount) || 0);

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        throw new Error("Missing payment verification details");
    }
    if (topupAmount < 10 || topupAmount > 50000) {
        throw new Error("Invalid top-up amount");
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest("hex");

    if (expectedSignature !== razorpay_signature) {
        throw new Error("Payment verification failed. Invalid signature");
    }

    await creditWalletService(
        userId,
        topupAmount,
        "Added money to wallet via Razorpay"
    );

    return getWalletService(userId);
};
