import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import './Checkout.css'

const INITIAL_ADDRESS_FORM = {
    fullName: '',
    phone: '',
    addressLine: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false
}

function CheckoutPage() {
    const location = useLocation()
    const navigate = useNavigate()
    const selectedIds = location.state?.selectedIds || []

    const [addresses, setAddresses] = useState([])
    const [selectedAddressId, setSelectedAddressId] = useState('')
    const [summary, setSummary] = useState({
        items: [],
        subtotal: 0,
        discount: 0,
        shippingFee: 0,
        taxAmount: 0,
        total: 0
    })

    const [loading, setLoading] = useState(true)
    const [placingOrder, setPlacingOrder] = useState(false)
    const [showConfirmOrderModal, setShowConfirmOrderModal] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('COD')
    const [walletBalance, setWalletBalance] = useState(0)
    const [addingWalletMoney, setAddingWalletMoney] = useState(false)
    const [couponInput, setCouponInput] = useState('')
    const [appliedCoupon, setAppliedCoupon] = useState(null)
    const [availableCoupons, setAvailableCoupons] = useState([])
    const [couponError, setCouponError] = useState('')
    const [couponSuccess, setCouponSuccess] = useState('')
    const [applyingCoupon, setApplyingCoupon] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')

    // Address Add/Edit Form States
    const [showAddressForm, setShowAddressForm] = useState(false)
    const [editingAddressId, setEditingAddressId] = useState(null)
    const [addressForm, setAddressForm] = useState(INITIAL_ADDRESS_FORM)
    const [addressErrors, setAddressErrors] = useState({})
    const [savingAddress, setSavingAddress] = useState(false)

    useEffect(() => {
        const loadCheckoutData = async () => {
            try {
                const query =
                    selectedIds.length > 0
                        ? `?cartItemIds=${selectedIds.join(',')}`
                        : ''
                const response = await api.get(
                    `/orders/checkout-summary${query}`
                )
                const fetchedAddresses = response.data.addresses || []

                setAddresses(fetchedAddresses)
                const defaultAddr =
                    fetchedAddresses.find((addr) => addr.isDefault) ||
                    fetchedAddresses[0]
                setSelectedAddressId((prev) => prev || defaultAddr?._id || '')

                setSummary({
                    items: response.data.items || [],
                    subtotal: response.data.subtotal || 0,
                    discount: response.data.discount || 0,
                    shippingFee: response.data.shippingFee || 0,
                    taxAmount: response.data.taxAmount || 0,
                    total: response.data.total || 0
                })

                try {
                    const walletRes = await api.get('/wallet')
                    setWalletBalance(walletRes.data.balance || 0)
                } catch {
                    setWalletBalance(0)
                }

                try {
                    const couponRes = await api.get('/coupons/available')
                    setAvailableCoupons(couponRes.data.coupons || [])
                } catch {
                    setAvailableCoupons([])
                }
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message ||
                    'Unable to load checkout details'
                )
            } finally {
                setLoading(false)
            }
        }

        loadCheckoutData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const validateAddressField = (fieldName, value) => {
        const trimmed = (value || '').trim()

        if (fieldName === 'fullName') {
            if (!trimmed) return 'Full name is required'
            if (trimmed.length < 2)
                return 'Full name must be at least 2 characters'
            if (trimmed.length > 50)
                return 'Full name cannot exceed 50 characters'
            if (!/^[A-Za-z\s]+$/.test(trimmed))
                return 'Name should contain only letters'
            return ''
        }

        if (fieldName === 'phone') {
            if (!trimmed) return 'Phone number is required'
            if (!/^[6-9]\d{9}$/.test(trimmed)) {
                return 'Enter a valid 10-digit Indian phone number (starting with 6-9)'
            }
            return ''
        }

        if (fieldName === 'addressLine') {
            if (!trimmed) return 'Address is required'
            if (trimmed.length < 5)
                return 'Address must be at least 5 characters'
            if (trimmed.length > 100)
                return 'Address cannot exceed 100 characters'
            return ''
        }

        if (fieldName === 'city') {
            if (!trimmed) return 'City is required'
            if (trimmed.length < 2) return 'City must be at least 2 characters'
            if (!/^[A-Za-z\s]+$/.test(trimmed))
                return 'City should contain only letters'
            return ''
        }

        if (fieldName === 'state') {
            if (!trimmed) return 'State is required'
            if (trimmed.length < 2) return 'State must be at least 2 characters'
            if (!/^[A-Za-z\s]+$/.test(trimmed))
                return 'State should contain only letters'
            return ''
        }

        if (fieldName === 'pincode') {
            if (!trimmed) return 'Pincode is required'
            if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
                return 'Enter a valid 6-digit Indian pincode'
            }
            return ''
        }

        return ''
    }

    const handleAddressFieldChange = async (fieldName, value) => {
        setAddressForm((prev) => ({ ...prev, [fieldName]: value }))

        if (addressErrors[fieldName]) {
            setAddressErrors((prev) => ({
                ...prev,
                [fieldName]: validateAddressField(fieldName, value)
            }))
        }

        if (fieldName === 'pincode') {
            const pin = value.trim()
            if (pin.length === 6 && /^[1-9][0-9]{5}$/.test(pin)) {
                try {
                    const res = await fetch(
                        `https://api.postalpincode.in/pincode/${pin}`
                    )
                    const data = await res.json()
                    const detectedState =
                        data?.[0]?.Status === 'Success'
                            ? data[0]?.PostOffice?.[0]?.State
                            : ''
                    if (detectedState) {
                        setAddressForm((prev) => ({
                            ...prev,
                            state: detectedState
                        }))
                        setAddressErrors((prev) => ({ ...prev, state: '' }))
                    }
                } catch (err) {
                    console.error('Pincode fetch error:', err)
                }
            }
        }
    }

    const handleAddressFieldBlur = (fieldName) => {
        setAddressErrors((prev) => ({
            ...prev,
            [fieldName]: validateAddressField(fieldName, addressForm[fieldName])
        }))
    }

    const allowDigitsOnly = (event) => {
        if (
            !/[0-9]/.test(event.key) &&
            !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(
                event.key
            )
        ) {
            event.preventDefault()
        }
    }

    const openAddAddress = () => {
        setEditingAddressId(null)
        setAddressForm(INITIAL_ADDRESS_FORM)
        setAddressErrors({})
        setShowAddressForm(true)
    }

    const openEditAddress = (address) => {
        setEditingAddressId(address._id)
        setAddressForm({
            fullName: address.fullName || '',
            phone: address.phone || '',
            addressLine: address.addressLine || '',
            city: address.city || '',
            state: address.state || '',
            pincode: address.pincode || '',
            isDefault: Boolean(address.isDefault)
        })
        setAddressErrors({})
        setShowAddressForm(true)
    }

    const handleSaveAddress = async (event) => {
        event.preventDefault()
        const fields = [
            'fullName',
            'phone',
            'addressLine',
            'city',
            'state',
            'pincode'
        ]
        const nextErrors = {}
        fields.forEach((field) => {
            const msg = validateAddressField(field, addressForm[field])
            if (msg) nextErrors[field] = msg
        })

        if (Object.keys(nextErrors).length > 0) {
            setAddressErrors(nextErrors)
            return
        }

        const payload = {
            fullName: addressForm.fullName.trim(),
            phone: addressForm.phone.trim(),
            addressLine: addressForm.addressLine.trim(),
            city: addressForm.city.trim(),
            state: addressForm.state.trim(),
            pincode: addressForm.pincode.trim(),
            isDefault: addressForm.isDefault
        }

        setErrorMsg('')
        setSavingAddress(true)
        try {
            if (editingAddressId) {
                const res = await api.patch(
                    `/user/addresses/${editingAddressId}`,
                    payload
                )
                setAddresses(res.data.addresses || [])
            } else {
                const res = await api.post('/user/addresses', payload)
                const updatedAddresses = res.data.addresses || []
                setAddresses(updatedAddresses)
                const newest = updatedAddresses[updatedAddresses.length - 1]
                if (newest) setSelectedAddressId(newest._id)
            }
            setShowAddressForm(false)
            setEditingAddressId(null)
            setAddressErrors({})
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to save address'
            )
        } finally {
            setSavingAddress(false)
        }
    }

    const handleSetDefault = async (addressId) => {
        setErrorMsg('')
        try {
            const res = await api.patch(`/user/addresses/${addressId}/default`)
            setAddresses(res.data.addresses || [])
            setSelectedAddressId(addressId)
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message ||
                'Failed to update default address'
            )
        }
    }

    const handlePlaceOrder = async () => {
        if (!selectedAddressId) {
            setErrorMsg('Please add or select a delivery address')
            return
        }

        setShowConfirmOrderModal(false)
        setErrorMsg('')
        setPlacingOrder(true)
        try {
            const cartItemIds = summary.items.map((item) => item.cartItemId)
            const endpoint =
                paymentMethod === 'WALLET'
                    ? '/orders/wallet/place'
                    : '/orders/place'
            const response = await api.post(endpoint, {
                addressId: selectedAddressId,
                cartItemIds,
                couponCode: appliedCoupon?.code || ''
            })

            sessionStorage.removeItem('cartSelectedIds')
            window.dispatchEvent(new Event('updateNavbarCounts'))
            const createdOrder = response.data.order
            navigate(`/order-success/${createdOrder._id}`, {
                replace: true,
                state: { order: createdOrder }
            })
        } catch (error) {
            navigate('/order-failed', {
                replace: true,
                state: {
                    errorMessage:
                        error.response?.data?.message ||
                        'Your payment could not be processed at this time.',
                    selectedIds
                }
            })
        } finally {
            setPlacingOrder(false)
        }
    }

    const handleRazorpayPayment = async () => {
        if (!selectedAddressId) {
            setErrorMsg('Please add or select a delivery address')
            return
        }

        if (!window.Razorpay) {
            setErrorMsg(
                'Razorpay SDK failed to load. Please refresh the page and try again.'
            )
            return
        }

        setErrorMsg('')
        setPlacingOrder(true)

        try {
            const cartItemIds = summary.items.map((item) => item.cartItemId)
            const orderRes = await api.post('/orders/razorpay/create-order', {
                addressId: selectedAddressId,
                cartItemIds,
                couponCode: appliedCoupon?.code || ''
            })

            const { razorpayOrderId, amount, currency, keyId, customer } =
                orderRes.data

            const options = {
                key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount,
                currency,
                name: 'YUMERA',
                description: 'Luxury Fragrance Order',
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
                            '/orders/razorpay/verify',
                            {
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id:
                                    response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                addressId: selectedAddressId,
                                cartItemIds,
                                couponCode: appliedCoupon?.code || ''
                            }
                        )

                        sessionStorage.removeItem('cartSelectedIds')
                        window.dispatchEvent(new Event('updateNavbarCounts'))
                        const createdOrder = verifyRes.data.order
                        navigate(`/order-success/${createdOrder._id}`, {
                            replace: true,
                            state: { order: createdOrder }
                        })
                    } catch (verifyError) {
                        navigate('/order-failed', {
                            replace: true,
                            state: {
                                errorMessage:
                                    verifyError.response?.data?.message ||
                                    'Payment verification failed. Please contact support.',
                                selectedIds
                            }
                        })
                    } finally {
                        setPlacingOrder(false)
                    }
                },
                modal: {
                    ondismiss: () => {
                        setPlacingOrder(false)
                        setErrorMsg(
                            'Payment was cancelled. Your cart items are still saved.'
                        )
                    }
                }
            }

            const razorpay = new window.Razorpay(options)
            razorpay.on('payment.failed', (failedResponse) => {
                razorpay.close()
                document
                    .querySelectorAll('.razorpay-container')
                    .forEach((el) => el.remove())
                setPlacingOrder(false)
                navigate('/order-failed', {
                    replace: true,
                    state: {
                        errorMessage:
                            failedResponse.error?.description ||
                            'Your online payment could not be completed.',
                        selectedIds
                    }
                })
            })
            razorpay.open()
        } catch (error) {
            setPlacingOrder(false)
            setErrorMsg(
                error.response?.data?.message ||
                'Unable to start online payment'
            )
        }
    }

    const handleWalletPayment = async () => {
        setShowConfirmOrderModal(false)
        setErrorMsg('')
        setPlacingOrder(true)

        try {
            const cartItemIds = summary.items.map((item) => item.cartItemId)
            const response = await api.post('/orders/wallet/place', {
                addressId: selectedAddressId,
                cartItemIds,
                couponCode: appliedCoupon?.code || ''
            })

            sessionStorage.removeItem('cartSelectedIds')
            window.dispatchEvent(new Event('updateNavbarCounts'))
            const createdOrder = response.data.order
            navigate(`/order-success/${createdOrder._id}`, {
                replace: true,
                state: { order: createdOrder }
            })
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Unable to pay using wallet'
            )
        } finally {
            setPlacingOrder(false)
        }
    }

    const couponDiscount = appliedCoupon?.couponDiscount || 0
    const finalTotal = Math.max(0, summary.total - couponDiscount)

    const handleTopupWalletFromCheckout = async (event) => {
        event.stopPropagation()
        const neededAmount = Math.max(10, finalTotal - walletBalance)

        if (!window.Razorpay) {
            setErrorMsg(
                'Razorpay SDK failed to load. Please refresh the page and try again.'
            )
            return
        }

        setErrorMsg('')
        setAddingWalletMoney(true)
        try {
            const res = await api.post('/wallet/topup/create-order', {
                amount: neededAmount
            })
            const {
                razorpayOrderId,
                amount: rzpAmount,
                currency,
                keyId,
                topupAmount,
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
                theme: { color: '#0F172A' },
                retry: { enabled: false },
                handler: async (response) => {
                    try {
                        const verifyRes = await api.post(
                            '/wallet/topup/verify',
                            {
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id:
                                    response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                amount: topupAmount
                            }
                        )
                        setWalletBalance(verifyRes.data.balance || 0)
                        setPaymentMethod('WALLET')
                    } catch (err) {
                        setErrorMsg(
                            err.response?.data?.message ||
                            'Wallet top-up verification failed'
                        )
                    } finally {
                        setAddingWalletMoney(false)
                    }
                },
                modal: {
                    ondismiss: () => {
                        setAddingWalletMoney(false)
                    }
                }
            }

            const razorpay = new window.Razorpay(options)
            razorpay.on('payment.failed', (failedRes) => {
                razorpay.close()
                document
                    .querySelectorAll('.razorpay-container')
                    .forEach((el) => el.remove())
                setAddingWalletMoney(false)
                setErrorMsg(
                    failedRes.error?.description || 'Wallet top-up failed'
                )
            })
            razorpay.open()
        } catch (error) {
            setAddingWalletMoney(false)
            setErrorMsg(
                error.response?.data?.message || 'Unable to start wallet top-up'
            )
        }
    }

    const handleApplyCoupon = async (codeOverride = '') => {
        if (appliedCoupon) {
            setCouponError(
                'Only one coupon can be applied per order. Remove the current coupon first.'
            )
            return
        }

        const codeToApply = (codeOverride || couponInput).trim().toUpperCase()
        if (!codeToApply) {
            setCouponError('Please enter a coupon code')
            return
        }

        setCouponError('')
        setCouponSuccess('')
        setApplyingCoupon(true)
        try {
            const discountedSubtotal = summary.subtotal - summary.discount
            const res = await api.post('/coupons/apply', {
                code: codeToApply,
                orderAmount: discountedSubtotal,
                originalSubtotal: summary.subtotal,
                offerDiscount: summary.discount
            })
            setAppliedCoupon(res.data.coupon)
            setCouponInput(res.data.coupon.code)
            setCouponSuccess(res.data.message)
        } catch (err) {
            setCouponError(err.response?.data?.message || 'Invalid coupon code')
        } finally {
            setApplyingCoupon(false)
        }
    }

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null)
        setCouponInput('')
        setCouponError('')
        setCouponSuccess('')
    }

    const handlePlaceOrderClick = () => {
        if (!selectedAddressId) {
            setErrorMsg(
                'Please add or select a delivery address before placing your order'
            )
            window.scrollTo({ top: 0, behavior: 'smooth' })
            return
        }

        if (paymentMethod === 'WALLET' && walletBalance < summary.total) {
            setErrorMsg(
                `Insufficient wallet balance. Available balance is ₹${walletBalance}`
            )
            return
        }

        if (paymentMethod === 'RAZORPAY') {
            handleRazorpayPayment()
        } else {
            setShowConfirmOrderModal(true)
        }
    }

    return (
        <div className="chk-page">
            <Navbar />

            <main className="chk-container">
                <div className="chk-top-bar">
                    <div>
                        <span className="chk-eyebrow">YUMERA ATELIER</span>
                        <h1>Checkout</h1>
                        <p>Complete your order securely and effortlessly.</p>
                    </div>

                    <div className="chk-steps">
                        <Link to="/cart" className="chk-step">
                            1. Cart
                        </Link>
                        <span className="chk-step active">2. Checkout</span>
                        <span className="chk-step">3. Confirmation</span>
                    </div>
                </div>

                {errorMsg && <div className="chk-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="chk-empty">Loading checkout...</div>
                ) : summary.items.length === 0 ? (
                    <div className="chk-empty">
                        <p>No items found for checkout.</p>
                        <Link to="/cart" className="chk-primary-btn">
                            BACK TO CART
                        </Link>
                    </div>
                ) : (
                    <div className="chk-grid">
                        {/* Left Column: Address & Payment */}
                        <div className="chk-left">
                            {/* 1. Delivery Address */}
                            <section className="chk-card">
                                <div className="chk-card-head">
                                    <h2>
                                        <span className="chk-num">1</span>{' '}
                                        Delivery Address
                                    </h2>
                                    <span className="chk-badge-step">
                                        STEP 1 OF 2
                                    </span>
                                </div>

                                {addresses.length === 0 && !showAddressForm && (
                                    <p className="chk-muted">
                                        No saved addresses yet. Add one below to
                                        continue.
                                    </p>
                                )}

                                <div className="chk-address-list">
                                    {addresses.map((address) => {
                                        const isSelected =
                                            selectedAddressId === address._id
                                        return (
                                            <div
                                                key={address._id}
                                                className={`chk-address-box ${isSelected ? 'selected' : ''}`}
                                                onClick={() =>
                                                    setSelectedAddressId(
                                                        address._id
                                                    )
                                                }
                                            >
                                                <div className="chk-address-top">
                                                    <div className="chk-radio-row">
                                                        <input
                                                            type="radio"
                                                            name="selectedAddress"
                                                            checked={isSelected}
                                                            onChange={() =>
                                                                setSelectedAddressId(
                                                                    address._id
                                                                )
                                                            }
                                                        />
                                                        <strong>
                                                            {address.fullName}
                                                        </strong>
                                                        {address.isDefault && (
                                                            <span className="chk-primary-tag">
                                                                PRIMARY
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div
                                                        className="chk-addr-actions"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        {!address.isDefault && (
                                                            <button
                                                                type="button"
                                                                className="chk-link-btn"
                                                                onClick={() =>
                                                                    handleSetDefault(
                                                                        address._id
                                                                    )
                                                                }
                                                            >
                                                                Set Default
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="chk-link-btn"
                                                            onClick={() =>
                                                                openEditAddress(
                                                                    address
                                                                )
                                                            }
                                                        >
                                                            EDIT
                                                        </button>
                                                    </div>
                                                </div>

                                                <p className="chk-address-text">
                                                    {address.addressLine},{' '}
                                                    {address.city},{' '}
                                                    {address.state} -{' '}
                                                    {address.pincode}
                                                </p>
                                                <p className="chk-address-phone">
                                                    Phone: {address.phone}
                                                </p>
                                            </div>
                                        )
                                    })}
                                </div>

                                {!showAddressForm ? (
                                    <button
                                        type="button"
                                        className="chk-add-addr-btn"
                                        onClick={openAddAddress}
                                    >
                                        + ADD NEW ADDRESS
                                    </button>
                                ) : (
                                    <form
                                        className="chk-addr-form"
                                        onSubmit={handleSaveAddress}
                                        noValidate
                                    >
                                        <h3>
                                            {editingAddressId
                                                ? 'Edit Address'
                                                : 'Add New Address'}
                                        </h3>
                                        <div className="chk-form-row">
                                            <div className="chk-field-group">
                                                <input
                                                    type="text"
                                                    maxLength={50}
                                                    placeholder="Full Name"
                                                    value={addressForm.fullName}
                                                    onChange={(e) =>
                                                        handleAddressFieldChange(
                                                            'fullName',
                                                            e.target.value
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        handleAddressFieldBlur(
                                                            'fullName'
                                                        )
                                                    }
                                                />
                                                {addressErrors.fullName && (
                                                    <p className="chk-field-error">
                                                        {addressErrors.fullName}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="chk-field-group">
                                                <input
                                                    type="tel"
                                                    maxLength={10}
                                                    placeholder="10-digit Phone Number"
                                                    onKeyDown={allowDigitsOnly}
                                                    value={addressForm.phone}
                                                    onChange={(e) =>
                                                        handleAddressFieldChange(
                                                            'phone',
                                                            e.target.value
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        handleAddressFieldBlur(
                                                            'phone'
                                                        )
                                                    }
                                                />
                                                {addressErrors.phone && (
                                                    <p className="chk-field-error">
                                                        {addressErrors.phone}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="chk-field-group">
                                            <input
                                                type="text"
                                                maxLength={100}
                                                placeholder="House No, Street, Landmark"
                                                value={addressForm.addressLine}
                                                onChange={(e) =>
                                                    handleAddressFieldChange(
                                                        'addressLine',
                                                        e.target.value
                                                    )
                                                }
                                                onBlur={() =>
                                                    handleAddressFieldBlur(
                                                        'addressLine'
                                                    )
                                                }
                                            />
                                            {addressErrors.addressLine && (
                                                <p className="chk-field-error">
                                                    {addressErrors.addressLine}
                                                </p>
                                            )}
                                        </div>
                                        <div className="chk-form-row">
                                            <div className="chk-field-group">
                                                <input
                                                    type="text"
                                                    maxLength={50}
                                                    placeholder="City"
                                                    value={addressForm.city}
                                                    onChange={(e) =>
                                                        handleAddressFieldChange(
                                                            'city',
                                                            e.target.value
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        handleAddressFieldBlur(
                                                            'city'
                                                        )
                                                    }
                                                />
                                                {addressErrors.city && (
                                                    <p className="chk-field-error">
                                                        {addressErrors.city}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="chk-field-group">
                                                <input
                                                    type="text"
                                                    maxLength={50}
                                                    placeholder="State"
                                                    value={addressForm.state}
                                                    onChange={(e) =>
                                                        handleAddressFieldChange(
                                                            'state',
                                                            e.target.value
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        handleAddressFieldBlur(
                                                            'state'
                                                        )
                                                    }
                                                />
                                                {addressErrors.state && (
                                                    <p className="chk-field-error">
                                                        {addressErrors.state}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="chk-field-group">
                                                <input
                                                    type="text"
                                                    maxLength={6}
                                                    placeholder="6-digit Pincode"
                                                    onKeyDown={allowDigitsOnly}
                                                    value={addressForm.pincode}
                                                    onChange={(e) =>
                                                        handleAddressFieldChange(
                                                            'pincode',
                                                            e.target.value
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        handleAddressFieldBlur(
                                                            'pincode'
                                                        )
                                                    }
                                                />
                                                {addressErrors.pincode && (
                                                    <p className="chk-field-error">
                                                        {addressErrors.pincode}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <label className="chk-checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={addressForm.isDefault}
                                                onChange={(e) =>
                                                    setAddressForm({
                                                        ...addressForm,
                                                        isDefault:
                                                            e.target.checked
                                                    })
                                                }
                                            />
                                            <span>Set as default address</span>
                                        </label>
                                        <div className="chk-form-actions">
                                            <button
                                                type="submit"
                                                className="chk-primary-btn"
                                                disabled={savingAddress}
                                            >
                                                {savingAddress
                                                    ? 'SAVING...'
                                                    : 'SAVE ADDRESS'}
                                            </button>
                                            <button
                                                type="button"
                                                className="chk-outline-btn"
                                                onClick={() => {
                                                    setShowAddressForm(false)
                                                    setAddressErrors({})
                                                }}
                                            >
                                                CANCEL
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </section>

                            {/* 2. Payment Method */}
                            <section className="chk-card">
                                <div className="chk-card-head">
                                    <h2>
                                        <span className="chk-num">2</span>{' '}
                                        Payment Method
                                    </h2>
                                    <span className="chk-badge-step">
                                        STEP 2 OF 2
                                    </span>
                                </div>

                                <div
                                    className={`chk-payment-box ${paymentMethod === 'RAZORPAY' ? 'selected' : ''}`}
                                    onClick={() => setPaymentMethod('RAZORPAY')}
                                    style={{
                                        marginBottom: '12px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <div className="chk-radio-row">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            checked={
                                                paymentMethod === 'RAZORPAY'
                                            }
                                            onChange={() =>
                                                setPaymentMethod('RAZORPAY')
                                            }
                                        />
                                        <strong>
                                            Online Payment (Razorpay)
                                        </strong>
                                    </div>
                                    <p className="chk-address-text">
                                        Pay securely via UPI, Credit/Debit Card,
                                        Net Banking, or Wallets.
                                    </p>
                                </div>

                                <div
                                    className={`chk-payment-box ${paymentMethod === 'WALLET' ? 'selected' : ''}`}
                                    onClick={() => {
                                        if (walletBalance >= finalTotal) {
                                            setPaymentMethod('WALLET')
                                        }
                                    }}
                                    style={{
                                        marginBottom: '12px',
                                        cursor:
                                            walletBalance >= finalTotal
                                                ? 'pointer'
                                                : 'default',
                                        opacity:
                                            walletBalance >= finalTotal
                                                ? 1
                                                : 0.9
                                    }}
                                >
                                    <div className="chk-radio-row">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            checked={paymentMethod === 'WALLET'}
                                            disabled={
                                                walletBalance < finalTotal
                                            }
                                            onChange={() =>
                                                setPaymentMethod('WALLET')
                                            }
                                        />
                                        <strong>
                                            Yumera Wallet (Balance: ₹
                                            {walletBalance})
                                        </strong>
                                    </div>
                                    <p className="chk-address-text">
                                        {walletBalance >= finalTotal
                                            ? 'Pay instantly using your available Yumera Wallet balance.'
                                            : `Insufficient balance (₹${finalTotal - walletBalance} more needed).`}
                                    </p>
                                    {walletBalance < finalTotal && (
                                        <button
                                            type="button"
                                            className="chk-primary-btn"
                                            disabled={addingWalletMoney}
                                            onClick={
                                                handleTopupWalletFromCheckout
                                            }
                                            style={{
                                                marginTop: '10px',
                                                padding: '7px 14px',
                                                fontSize: '12px'
                                            }}
                                        >
                                            {addingWalletMoney
                                                ? 'ADDING MONEY...'
                                                : `+ ADD ₹${Math.max(10, finalTotal - walletBalance)} TO WALLET`}
                                        </button>
                                    )}
                                </div>

                                <div
                                    className={`chk-payment-box ${paymentMethod === 'COD' ? 'selected' : ''}`}
                                    onClick={() => setPaymentMethod('COD')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className="chk-radio-row">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            checked={paymentMethod === 'COD'}
                                            onChange={() =>
                                                setPaymentMethod('COD')
                                            }
                                        />
                                        <strong>Cash on Delivery (COD)</strong>
                                    </div>
                                    <p className="chk-address-text">
                                        Pay in cash when your luxury fragrance
                                        is delivered. No extra charge.
                                    </p>
                                </div>
                            </section>
                        </div>

                        {/* Right Column: Order Summary */}
                        <aside className="chk-summary-card">
                            <div className="chk-summary-head">
                                <h2>Order Summary</h2>
                                <Link to="/cart" className="chk-link-btn">
                                    Edit Cart
                                </Link>
                            </div>

                            <div className="chk-items-list">
                                {summary.items.map((item) => (
                                    <div
                                        key={item.cartItemId}
                                        className="chk-item-row"
                                    >
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                        />
                                        <div className="chk-item-info">
                                            <h4>{item.name}</h4>
                                            <span>
                                                {item.size} • Qty:{' '}
                                                {item.quantity}
                                            </span>
                                            {item.appliedOfferName && (
                                                <span
                                                    style={{
                                                        display: 'block',
                                                        color: '#15803d',
                                                        fontSize: '11px',
                                                        fontWeight: 600,
                                                        marginTop: '2px'
                                                    }}
                                                >
                                                    Offer:{' '}
                                                    {item.appliedOfferName} (
                                                    {
                                                        item.appliedOfferPercentage
                                                    }
                                                    % OFF)
                                                </span>
                                            )}
                                        </div>
                                        <div className="chk-item-price">
                                            ₹{item.itemTotal}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Coupon Apply / Remove Box */}
                            <div
                                style={{
                                    padding: '14px 0',
                                    borderTop: '1px solid #e2e8f0',
                                    borderBottom: '1px solid #e2e8f0',
                                    marginBottom: '14px'
                                }}
                            >
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input
                                        type="text"
                                        placeholder="Enter coupon code"
                                        value={couponInput}
                                        disabled={Boolean(appliedCoupon)}
                                        onChange={(e) =>
                                            setCouponInput(
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        style={{
                                            flex: 1,
                                            padding: '9px 12px',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '6px',
                                            fontSize: '13px'
                                        }}
                                    />
                                    {appliedCoupon ? (
                                        <button
                                            type="button"
                                            className="chk-outline-btn"
                                            onClick={handleRemoveCoupon}
                                            style={{
                                                padding: '8px 14px',
                                                fontSize: '12px'
                                            }}
                                        >
                                            REMOVE
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="chk-primary-btn"
                                            disabled={applyingCoupon}
                                            onClick={() => handleApplyCoupon()}
                                            style={{
                                                padding: '8px 16px',
                                                fontSize: '12px'
                                            }}
                                        >
                                            {applyingCoupon ? '...' : 'APPLY'}
                                        </button>
                                    )}
                                </div>
                                {couponError && (
                                    <p
                                        style={{
                                            color: '#b91c1c',
                                            fontSize: '12px',
                                            margin: '6px 0 0'
                                        }}
                                    >
                                        {couponError}
                                    </p>
                                )}
                                {couponSuccess && (
                                    <p
                                        style={{
                                            color: '#15803d',
                                            fontSize: '12px',
                                            margin: '6px 0 0'
                                        }}
                                    >
                                        {couponSuccess}
                                    </p>
                                )}

                                {!appliedCoupon &&
                                    availableCoupons.length > 0 && (
                                        <div
                                            style={{
                                                marginTop: '10px',
                                                display: 'flex',
                                                flexWrap: 'wrap',
                                                gap: '6px'
                                            }}
                                        >
                                            {availableCoupons.map((c) => (
                                                <button
                                                    key={c._id}
                                                    type="button"
                                                    onClick={() =>
                                                        handleApplyCoupon(
                                                            c.code
                                                        )
                                                    }
                                                    style={{
                                                        fontSize: '11px',
                                                        padding: '4px 8px',
                                                        border: '1px dashed #94a3b8',
                                                        borderRadius: '6px',
                                                        background: '#faf8f4',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {c.code} (
                                                    {c.discountType ===
                                                        'percentage'
                                                        ? `${c.discountValue}%`
                                                        : `₹${c.discountValue}`}{' '}
                                                    OFF)
                                                </button>
                                            ))}
                                        </div>
                                    )}
                            </div>

                            <div className="chk-totals">
                                <div className="chk-total-row">
                                    <span>
                                        Subtotal ({summary.items.length} items)
                                    </span>
                                    <span>₹{summary.subtotal}</span>
                                </div>
                                {summary.discount > 0 && (
                                    <div className="chk-total-row chk-discount">
                                        <span>Product Discount</span>
                                        <span>-₹{summary.discount}</span>
                                    </div>
                                )}
                                {couponDiscount > 0 && (
                                    <div className="chk-total-row chk-discount">
                                        <span>
                                            Coupon ({appliedCoupon.code})
                                        </span>
                                        <span>-₹{couponDiscount}</span>
                                    </div>
                                )}
                                <div className="chk-total-row">
                                    <span>Tax (18%)</span>
                                    <span>₹{summary.taxAmount}</span>
                                </div>
                                <div className="chk-total-row">
                                    <span>Shipping</span>
                                    <span>
                                        {summary.shippingFee === 0
                                            ? 'FREE'
                                            : `₹${summary.shippingFee}`}
                                    </span>
                                </div>
                                <div className="chk-grand-total">
                                    <div>
                                        <strong>Total</strong>
                                        <small>
                                            Including taxes & applicable charges
                                        </small>
                                    </div>
                                    <strong>₹{finalTotal}</strong>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="chk-primary-btn chk-full"
                                disabled={placingOrder}
                                onClick={handlePlaceOrderClick}
                            >
                                {placingOrder
                                    ? 'PROCESSING...'
                                    : paymentMethod === 'RAZORPAY'
                                        ? `PAY NOW — ₹${summary.total} →`
                                        : paymentMethod === 'WALLET'
                                            ? `PAY WITH WALLET — ₹${summary.total} →`
                                            : `PLACE ORDER — ₹${summary.total} →`}
                            </button>
                        </aside>
                    </div>
                )}
            </main>

            {showConfirmOrderModal && (
                <ConfirmationModal
                    message={
                        paymentMethod === 'WALLET'
                            ? `Confirm payment of ₹${summary.total} from your Yumera Wallet?`
                            : `Confirm Cash on Delivery order for ₹${summary.total}?`
                    }
                    onConfirm={
                        paymentMethod === 'WALLET'
                            ? handleWalletPayment
                            : handlePlaceOrder
                    }
                    onCancel={() => setShowConfirmOrderModal(false)}
                />
            )}

            <Footer />
        </div>
    )
}

export default CheckoutPage
