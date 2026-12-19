import { useEffect, useState } from "react"
import ProfileLayout from "../../userProfile/components/ProfileLayout"
import api from "../../../services/api"
import "./Wallet.css"

function WalletPage() {
    const [balance, setBalance] = useState(0)
    const [transactions, setTransactions] = useState([])
    const [referral, setReferral] = useState(null)
    const [referralInput, setReferralInput] = useState("")
    const [referralMsg, setReferralMsg] = useState("")
    const [referralError, setReferralError] = useState("")
    const [claiming, setClaiming] = useState(false)
    const [copiedText, setCopiedText] = useState("")
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState("")

    const refreshWalletAndReferral = async () => {
        const [walletRes, refRes] = await Promise.all([
            api.get("/wallet"),
            api.get("/referrals/my-code"),
        ])
        setBalance(walletRes.data.balance || 0)
        setTransactions(walletRes.data.transactions || [])
        setReferral(refRes.data)
    }

    useEffect(() => {
        const fetchWallet = async () => {
            try {
                const [walletRes, refRes] = await Promise.all([
                    api.get("/wallet"),
                    api.get("/referrals/my-code"),
                ])
                setBalance(walletRes.data.balance || 0)
                setTransactions(walletRes.data.transactions || [])
                setReferral(refRes.data)

                const savedRef = localStorage.getItem("pendingReferralCode")
                if (savedRef && !refRes.data.alreadyUsedReferral) {
                    setReferralInput(savedRef)
                }
            } catch (error) {
                setErrorMsg(error.response?.data?.message || "Failed to load wallet")
            } finally {
                setLoading(false)
            }
        }

        fetchWallet()
    }, [])

    const handleCopy = (value, label) => {
        navigator.clipboard?.writeText(value)
        setCopiedText(label)
        setTimeout(() => setCopiedText(""), 2000)
    }

    const handleApplyReferral = async (event) => {
        event.preventDefault()
        setReferralError("")
        setReferralMsg("")

        const cleanCode = referralInput.trim().toUpperCase()
        if (!cleanCode) {
            setReferralError("Please enter a referral code")
            return
        }

        setClaiming(true)
        try {
            const res = await api.post("/referrals/apply", { referralCode: cleanCode })
            setReferralMsg(res.data.message)
            setReferralInput("")
            localStorage.removeItem("pendingReferralCode")
            await refreshWalletAndReferral()
        } catch (error) {
            setReferralError(error.response?.data?.message || "Unable to apply referral code")
        } finally {
            setClaiming(false)
        }
    }

    return (
        <ProfileLayout>
            <div className="wlt-card">
                <div className="wlt-balance-box">
                    <span className="wlt-balance-label">YUMERA WALLET BALANCE</span>
                    <h2 className="wlt-balance-amount">₹{balance}</h2>
                    <p className="wlt-balance-note">
                        Refunds from cancelled or returned orders are credited here and can be used at checkout.
                    </p>
                </div>

                {errorMsg && <div className="wlt-alert">{errorMsg}</div>}

                {referral && (
                    <div
                        style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "18px",
                            marginBottom: "24px",
                            background: "#faf8f4",
                        }}
                    >
                        <h3 style={{ margin: "0 0 6px", fontSize: "17px", color: "#0f172a" }}>
                            Refer &amp; Earn ₹{referral.referrerBonus}
                        </h3>
                        <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#64748b" }}>
                            Share your code or invite link. When a friend joins, you earn ₹{referral.referrerBonus} and they get ₹{referral.newUserBonus}!
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "10px" }}>
                            <span
                                style={{
                                    padding: "8px 14px",
                                    background: "#ffffff",
                                    border: "1px dashed #0f172a",
                                    borderRadius: "6px",
                                    fontFamily: "monospace",
                                    fontWeight: 700,
                                }}
                            >
                                {referral.referralCode}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleCopy(referral.referralCode, "code")}
                                style={{
                                    padding: "8px 14px",
                                    background: "#0f172a",
                                    color: "#faf8f4",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                }}
                            >
                                {copiedText === "code" ? "COPIED!" : "COPY CODE"}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleCopy(referral.referralLink, "link")}
                                style={{
                                    padding: "8px 14px",
                                    background: "#ffffff",
                                    color: "#0f172a",
                                    border: "1px solid #0f172a",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                }}
                            >
                                {copiedText === "link" ? "LINK COPIED!" : "COPY INVITE LINK"}
                            </button>
                        </div>

                        <p style={{ fontSize: "12px", color: "#475569", margin: "0 0 12px" }}>
                            Friends referred: <strong>{referral.referredCount} / {referral.maxReferralLimit || 20}</strong>
                        </p>

                        {referral.alreadyLinkedReferral && !referral.alreadyUsedReferral && (
                            <p style={{ fontSize: "12px", color: "#b45309", margin: "0 0 10px" }}>
                                Referral linked! Your ₹{referral.newUserBonus} bonus will be credited after your first delivered order completes the {referral.returnWindowDays || 7}-day return period.
                            </p>
                        )}

                        {!referral.alreadyLinkedReferral && !referral.alreadyUsedReferral && (
                            <form onSubmit={handleApplyReferral} style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                <input
                                    type="text"
                                    placeholder="Have a friend's referral code?"
                                    value={referralInput}
                                    onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                                    style={{
                                        flex: 1,
                                        minWidth: "180px",
                                        padding: "8px 12px",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "6px",
                                        fontSize: "13px",
                                    }}
                                />
                                <button
                                    type="submit"
                                    disabled={claiming}
                                    style={{
                                        padding: "8px 16px",
                                        background: "#0f172a",
                                        color: "#faf8f4",
                                        border: "none",
                                        borderRadius: "6px",
                                        cursor: "pointer",
                                        fontSize: "12px",
                                    }}
                                >
                                    {claiming ? "APPLYING..." : "CLAIM BONUS"}
                                </button>
                            </form>
                        )}
                        {referralError && <p style={{ color: "#b91c1c", fontSize: "12px", margin: "6px 0 0" }}>{referralError}</p>}
                        {referralMsg && <p style={{ color: "#15803d", fontSize: "12px", margin: "6px 0 0" }}>{referralMsg}</p>}
                    </div>
                )}

                <h3 className="wlt-section-title">Transaction History</h3>

                {loading ? (
                    <div className="wlt-empty">Loading wallet...</div>
                ) : transactions.length === 0 ? (
                    <div className="wlt-empty">
                        No wallet transactions yet.
                    </div>
                ) : (
                    <div className="wlt-tx-list">
                        {transactions.map((tx) => (
                            <div key={tx._id} className="wlt-tx-row">
                                <div className="wlt-tx-info">
                                    <h4>{tx.description}</h4>
                                    <span className="wlt-tx-date">
                                        {new Date(tx.createdAt).toLocaleString("en-IN")}
                                    </span>
                                </div>
                                <div className={`wlt-tx-amount ${tx.type}`}>
                                    {tx.type === "credit" ? "+" : "-"}₹{tx.amount}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </ProfileLayout>
    )
}

export default WalletPage