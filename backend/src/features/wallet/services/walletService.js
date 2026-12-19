import Wallet from "../models/Wallet.js"

// Get user's wallet, or create an empty one if it doesn't exist
export const getOrCreateWallet = async (userId) => {
    let wallet = await Wallet.findOne({ userId })
    if (!wallet) {
        wallet = await Wallet.create({
            userId,
            balance: 0,
            transactions: [],
        })
    }
    return wallet
}

// Get wallet balance + newest transactions first
export const getWalletService = async (userId) => {
    const wallet = await getOrCreateWallet(userId)
    const sortedTransactions = [...wallet.transactions].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    )

    return {
        balance: wallet.balance,
        transactions: sortedTransactions,
    }
}

// Add money to wallet (used for refunds & referral rewards)
export const creditWalletService = async (userId, amount, description, orderId = null) => {
    const creditAmount = Math.round(Number(amount) || 0)
    if (creditAmount <= 0) {
        return null
    }

    const wallet = await getOrCreateWallet(userId)
    wallet.balance += creditAmount
    wallet.transactions.push({
        type: "credit",
        amount: creditAmount,
        description,
        orderId,
    })
    await wallet.save()
    return wallet
}

// Deduct money from wallet (used when paying with wallet at checkout)
export const debitWalletService = async (userId, amount, description, orderId = null) => {
    const debitAmount = Math.round(Number(amount) || 0)
    if (debitAmount <= 0) {
        throw new Error("Invalid wallet debit amount")
    }

    const wallet = await getOrCreateWallet(userId)
    if (wallet.balance < debitAmount) {
        throw new Error(`Insufficient wallet balance. Available balance is ₹${wallet.balance}`)
    }

    wallet.balance -= debitAmount
    wallet.transactions.push({
        type: "debit",
        amount: debitAmount,
        description,
        orderId,
    })
    await wallet.save()
    return wallet
}