import { useEffect, useState } from 'react'
import ProfileLayout from '../../userProfile/components/ProfileLayout'
import api from '../../../services/api'
import './Wallet.css'

function WalletPage() {
    const [balance, setBalance] = useState(0)
    const [transactions, setTransactions] = useState([])
    const [referral, setReferral] = useState(null)
    const [referralInput, setReferralInput] = useState('')
    const [referralMsg, setReferralMsg] = useState('')
    const [referralError, setReferralError] = useState('')
    const [claiming, setClaiming] = useState(false)
    const [copiedText, setCopiedText] = useState('')
    const [topupAmount, setTopupAmount] = useState('')
    const [addingMoney, setAddingMoney] = useState(false)
    const [topupError, setTopupError] = useState('')
    const [topupSuccess, setTopupSuccess] = useState('')
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')

    const refreshWalletAndReferral = async () => {
        const [walletRes, refRes] = await Promise.all([
            api.get('/wallet'),
            api.get('/referrals/my-code')
        ])
        setBalance(walletRes.data.balance || 0)
        setTransactions(walletRes.data.transactions || [])
        setReferral(refRes.data)
    }

    useEffect(() => {
        const fetchWallet = async () => {
            try {
                const [walletRes, refRes] = await Promise.all([
                    api.get('/wallet'),
                    api.get('/referrals/my-code')
                ])
                setBalance(walletRes.data.balance || 0)
                setTransactions(walletRes.data.transactions || [])
                setReferral(refRes.data)

                const savedRef = localStorage.getItem('pendingReferralCode')
                if (savedRef && !refRes.data.alreadyUsedReferral) {
                    setReferralInput(savedRef)
                }
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message || 'Failed to load wallet'
                )
            } finally {
                setLoading(false)
            }
        }
        fetchWallet()
    }, [])

    const handleCopy = (value, label) => {
        navigator.clipboard?.writeText(value)
        setCopiedText(label)
        setTimeout(() => setCopiedText(''), 2000)
    }

    const handleApplyReferral = async (event) => {
        event.preventDefault()
        setReferralError('')
        setReferralMsg('')

        const cleanCode = referralInput.trim().toUpperCase()
        if (!cleanCode) {
            setReferralError('Please enter a referral code')
            return
        }

        setClaiming(true)
        try {
            const res = await api.post('/referrals/apply', {
                referralCode: cleanCode
            })
            setReferralMsg(res.data.message)
            setReferralInput('')
            localStorage.removeItem('pendingReferralCode')
            await refreshWalletAndReferral()
        } catch (error) {
            setReferralError(
                error.response?.data?.message || 'Unable to apply referral code'
            )
        } finally {
            setClaiming(false)
        }
    }

    const handleAddMoney = async (event) => {
        event.preventDefault()
        setTopupError('')
        setTopupSuccess('')

        const amount = Math.round(Number(topupAmount) || 0)
        if (amount < 10 || amount > 50000) {
            setTopupError('Please enter an amount between ₹10 and ₹50,000')
            return
        }

        if (!window.Razorpay) {
            setTopupError(
                'Razorpay SDK failed to load. Please refresh the page and try again.'
            )
            return
        }

        setAddingMoney(true)
        try {
            const res = await api.post('/wallet/topup/create-order', { amount })
            const {
                razorpayOrderId,
                amount: rzpAmount,
                currency,
                keyId,
                topupAmount: verifiedAmt,
                customer
            } = res.data

            const options = {
                key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: rzpAmount,
                currency,
                name: 'YUMERA',
                description: 'Add Money to Yumera Wallet',
                order_id: razorpayOrderId,
                prefill: {
                    name: customer?.name || '',
                    email: customer?.email || '',
                    contact: customer?.phone || ''
                },
                theme: {
                    color: '#0F172A'
                },
                retry: {
                    enabled: false
                },
                handler: async (response) => {
                    try {
                        const verifyRes = await api.post(
                            '/wallet/topup/verify',
                            {
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id:
                                    response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                amount: verifiedAmt
                            }
                        )
                        setBalance(verifyRes.data.balance || 0)
                        setTransactions(verifyRes.data.transactions || [])
                        setTopupAmount('')
                        setTopupSuccess(
                            `₹${verifiedAmt} added to your wallet successfully!`
                        )
                    } catch (err) {
                        setTopupError(
                            err.response?.data?.message ||
                                'Payment verification failed'
                        )
                    } finally {
                        setAddingMoney(false)
                    }
                },
                modal: {
                    ondismiss: () => {
                        setAddingMoney(false)
                        setTopupError('Payment was cancelled.')
                    }
                }
            }

            const razorpay = new window.Razorpay(options)
            razorpay.on('payment.failed', (failedRes) => {
                razorpay.close()
                document
                    .querySelectorAll('.razorpay-container')
                    .forEach((el) => el.remove())
                setAddingMoney(false)
                setTopupError(
                    failedRes.error?.description ||
                        'Payment failed. Please try again.'
                )
            })
            razorpay.open()
        } catch (error) {
            setAddingMoney(false)
            setTopupError(
                error.response?.data?.message || 'Unable to start wallet top-up'
            )
        }
    }

    return (
        <ProfileLayout>
            <div className="wlt-card">
                <div className="wlt-balance-box">
                    <span className="wlt-balance-label">
                        YUMERA WALLET BALANCE
                    </span>
                    <h2 className="wlt-balance-amount">₹{balance}</h2>
                    <p className="wlt-balance-note">
                        Refunds from cancelled or returned orders are credited
                        here and can be used at checkout.
                    </p>
                </div>

                {errorMsg && <div className="wlt-alert">{errorMsg}</div>}

                {/* Add Money to Wallet */}
                <div
                    style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '18px',
                        marginBottom: '20px',
                        background: '#ffffff'
                    }}
                >
                    <h3
                        style={{
                            margin: '0 0 6px',
                            fontSize: '17px',
                            color: '#0f172a'
                        }}
                    >
                        Add Money to Wallet
                    </h3>
                    <p
                        style={{
                            margin: '0 0 12px',
                            fontSize: '13px',
                            color: '#64748b'
                        }}
                    >
                        Top up your Yumera Wallet securely via Razorpay for
                        instant checkout payments.
                    </p>

                    <div
                        style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                            marginBottom: '10px'
                        }}
                    >
                        {[500, 1000, 2000].map((preset) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                    setTopupAmount(String(preset))
                                    setTopupError('')
                                }}
                                style={{
                                    padding: '6px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '6px',
                                    background:
                                        topupAmount === String(preset)
                                            ? '#0f172a'
                                            : '#faf8f4',
                                    color:
                                        topupAmount === String(preset)
                                            ? '#faf8f4'
                                            : '#0f172a',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: 600
                                }}
                            >
                                +₹{preset}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={handleAddMoney}
                        style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap'
                        }}
                        noValidate
                    >
                        <input
                            type="number"
                            min="10"
                            max="50000"
                            placeholder="Enter amount (₹10 - ₹50,000)"
                            value={topupAmount}
                            onChange={(e) => setTopupAmount(e.target.value)}
                            style={{
                                flex: 1,
                                minWidth: '180px',
                                padding: '9px 12px',
                                border: '1px solid #cbd5e1',
                                borderRadius: '6px',
                                fontSize: '13px'
                            }}
                        />
                        <button
                            type="submit"
                            disabled={addingMoney}
                            style={{
                                padding: '9px 18px',
                                background: '#0f172a',
                                color: '#faf8f4',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: 600
                            }}
                        >
                            {addingMoney ? 'PROCESSING...' : 'ADD MONEY →'}
                        </button>
                    </form>
                    {topupError && (
                        <p
                            style={{
                                color: '#dc2626',
                                fontSize: '12px',
                                margin: '6px 0 0'
                            }}
                        >
                            {topupError}
                        </p>
                    )}
                    {topupSuccess && (
                        <p
                            style={{
                                color: '#15803d',
                                fontSize: '12px',
                                margin: '6px 0 0'
                            }}
                        >
                            {topupSuccess}
                        </p>
                    )}
                </div>

                {referral && (
                    <div
                        style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                            padding: '18px',
                            marginBottom: '24px',
                            background: '#faf8f4'
                        }}
                    >
                        <h3
                            style={{
                                margin: '0 0 6px',
                                fontSize: '17px',
                                color: '#0f172a'
                            }}
                        >
                            Refer &amp; Earn ₹{referral.referrerBonus}
                        </h3>
                        <p
                            style={{
                                margin: '0 0 12px',
                                fontSize: '13px',
                                color: '#64748b'
                            }}
                        >
                            Share your code or invite link. When a friend joins,
                            you earn ₹{referral.referrerBonus} and they get ₹
                            {referral.newUserBonus}!
                        </p>

                        <div
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '10px',
                                marginBottom: '10px'
                            }}
                        >
                            <span
                                style={{
                                    padding: '8px 14px',
                                    background: '#ffffff',
                                    border: '1px dashed #0f172a',
                                    borderRadius: '6px',
                                    fontFamily: 'monospace',
                                    fontWeight: 700
                                }}
                            >
                                {referral.referralCode}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    handleCopy(referral.referralCode, 'code')
                                }
                                style={{
                                    padding: '8px 14px',
                                    background: '#0f172a',
                                    color: '#faf8f4',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px'
                                }}
                            >
                                {copiedText === 'code'
                                    ? 'COPIED!'
                                    : 'COPY CODE'}
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    handleCopy(referral.referralLink, 'link')
                                }
                                style={{
                                    padding: '8px 14px',
                                    background: '#ffffff',
                                    color: '#0f172a',
                                    border: '1px solid #0f172a',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px'
                                }}
                            >
                                {copiedText === 'link'
                                    ? 'LINK COPIED!'
                                    : 'COPY INVITE LINK'}
                            </button>
                        </div>

                        <p
                            style={{
                                fontSize: '12px',
                                color: '#475569',
                                margin: '0 0 12px'
                            }}
                        >
                            Friends referred:{' '}
                            <strong>
                                {referral.referredCount} /{' '}
                                {referral.maxReferralLimit || 20}
                            </strong>
                        </p>

                        {referral.alreadyLinkedReferral &&
                            !referral.alreadyUsedReferral && (
                                <p
                                    style={{
                                        fontSize: '12px',
                                        color: '#b45309',
                                        margin: '0 0 10px'
                                    }}
                                >
                                    Referral linked! Your ₹
                                    {referral.newUserBonus} bonus will be
                                    credited after your first delivered order
                                    completes the{' '}
                                    {referral.returnWindowDays || 2}-day return
                                    period.
                                </p>
                            )}

                        {!referral.alreadyLinkedReferral &&
                            !referral.alreadyUsedReferral && (
                                <form
                                    onSubmit={handleApplyReferral}
                                    style={{
                                        display: 'flex',
                                        gap: '8px',
                                        flexWrap: 'wrap'
                                    }}
                                >
                                    <input
                                        type="text"
                                        placeholder="Have a friend's referral code?"
                                        value={referralInput}
                                        onChange={(e) =>
                                            setReferralInput(
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        style={{
                                            flex: 1,
                                            minWidth: '180px',
                                            padding: '8px 12px',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '6px',
                                            fontSize: '13px'
                                        }}
                                    />
                                    <button
                                        type="submit"
                                        disabled={claiming}
                                        style={{
                                            padding: '8px 16px',
                                            background: '#0f172a',
                                            color: '#faf8f4',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontSize: '12px'
                                        }}
                                    >
                                        {claiming
                                            ? 'APPLYING...'
                                            : 'CLAIM BONUS'}
                                    </button>
                                </form>
                            )}
                        {referralError && (
                            <p
                                style={{
                                    color: '#b91c1c',
                                    fontSize: '12px',
                                    margin: '6px 0 0'
                                }}
                            >
                                {referralError}
                            </p>
                        )}
                        {referralMsg && (
                            <p
                                style={{
                                    color: '#15803d',
                                    fontSize: '12px',
                                    margin: '6px 0 0'
                                }}
                            >
                                {referralMsg}
                            </p>
                        )}
                    </div>
                )}

                <h3 className="wlt-section-title">Transaction History</h3>

                {loading ? (
                    <div className="wlt-empty">Loading wallet...</div>
                ) : transactions.length === 0 ? (
                    <div className="wlt-empty">No wallet transactions yet.</div>
                ) : (
                    <div className="wlt-tx-list">
                        {transactions.map((tx) => (
                            <div key={tx._id} className="wlt-tx-row">
                                <div className="wlt-tx-info">
                                    <h4>{tx.description}</h4>
                                    <span className="wlt-tx-date">
                                        {new Date(tx.createdAt).toLocaleString(
                                            'en-IN'
                                        )}
                                    </span>
                                </div>
                                <div className={`wlt-tx-amount ${tx.type}`}>
                                    {tx.type === 'credit' ? '+' : '-'}₹
                                    {tx.amount}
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
