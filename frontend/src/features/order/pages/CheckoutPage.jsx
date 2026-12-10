import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import api from "../../../services/api"
import Navbar from "../../../components/common/Navbar"
import Footer from "../../../components/common/Footer"
import "./Checkout.css"

const INITIAL_ADDRESS_FORM = {
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
}

function CheckoutPage() {
    const location = useLocation()
    const navigate = useNavigate()
    const selectedIds = location.state?.selectedIds || []

    const [addresses, setAddresses] = useState([])
    const [selectedAddressId, setSelectedAddressId] = useState("")
    const [summary, setSummary] = useState({
        items: [],
        subtotal: 0,
        discount: 0,
        shippingFee: 0,
        taxAmount: 0,
        total: 0,
    })

    const [loading, setLoading] = useState(true)
    const [placingOrder, setPlacingOrder] = useState(false)
    const [errorMsg, setErrorMsg] = useState("")

    // Address Add/Edit Form States
    const [showAddressForm, setShowAddressForm] = useState(false)
    const [editingAddressId, setEditingAddressId] = useState(null)
    const [addressForm, setAddressForm] = useState(INITIAL_ADDRESS_FORM)
    const [savingAddress, setSavingAddress] = useState(false)

    useEffect(() => {
        const loadCheckoutData = async () => {
            try {
                const query = selectedIds.length > 0 ? `?cartItemIds=${selectedIds.join(",")}` : ""
                const response = await api.get(`/orders/checkout-summary${query}`)
                const fetchedAddresses = response.data.addresses || []

                setAddresses(fetchedAddresses)
                const defaultAddr = fetchedAddresses.find((addr) => addr.isDefault) || fetchedAddresses[0]
                setSelectedAddressId((prev) => prev || defaultAddr?._id || "")

                setSummary({
                    items: response.data.items || [],
                    subtotal: response.data.subtotal || 0,
                    discount: response.data.discount || 0,
                    shippingFee: response.data.shippingFee || 0,
                    taxAmount: response.data.taxAmount || 0,
                    total: response.data.total || 0,
                })
            } catch (error) {
                setErrorMsg(error.response?.data?.message || "Unable to load checkout details")
            } finally {
                setLoading(false)
            }
        }

        loadCheckoutData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const openAddAddress = () => {
        setEditingAddressId(null)
        setAddressForm(INITIAL_ADDRESS_FORM)
        setShowAddressForm(true)
    }

    const openEditAddress = (address) => {
        setEditingAddressId(address._id)
        setAddressForm({
            fullName: address.fullName || "",
            phone: address.phone || "",
            addressLine: address.addressLine || "",
            city: address.city || "",
            state: address.state || "",
            pincode: address.pincode || "",
            isDefault: Boolean(address.isDefault),
        })
        setShowAddressForm(true)
    }

    const handleSaveAddress = async (event) => {
        event.preventDefault()
        setErrorMsg("")
        setSavingAddress(true)
        try {
            if (editingAddressId) {
                const res = await api.patch(`/user/addresses/${editingAddressId}`, addressForm)
                setAddresses(res.data.addresses || [])
            } else {
                const res = await api.post("/user/addresses", addressForm)
                const updatedAddresses = res.data.addresses || []
                setAddresses(updatedAddresses)
                const newest = updatedAddresses[updatedAddresses.length - 1]
                if (newest) setSelectedAddressId(newest._id)
            }
            setShowAddressForm(false)
            setEditingAddressId(null)
        } catch (error) {
            setErrorMsg(error.response?.data?.message || "Failed to save address")
        } finally {
            setSavingAddress(false)
        }
    }

    const handleSetDefault = async (addressId) => {
        setErrorMsg("")
        try {
            const res = await api.patch(`/user/addresses/${addressId}/default`)
            setAddresses(res.data.addresses || [])
            setSelectedAddressId(addressId)
        } catch (error) {
            setErrorMsg(error.response?.data?.message || "Failed to update default address")
        }
    }

    const handlePlaceOrder = async () => {
        if (!selectedAddressId) {
            setErrorMsg("Please add or select a delivery address")
            return
        }

        setErrorMsg("")
        setPlacingOrder(true)
        try {
            const cartItemIds = summary.items.map((item) => item.cartItemId)
            const response = await api.post("/orders/place", {
                addressId: selectedAddressId,
                cartItemIds,
            })

            sessionStorage.removeItem("cartSelectedIds")
            window.dispatchEvent(new Event("updateNavbarCounts"))
            const createdOrder = response.data.order
            navigate(`/order-success/${createdOrder._id}`, {
                replace: true,
                state: { order: createdOrder },
            })
        } catch (error) {
            navigate("/order-failed", {
                replace: true,
                state: {
                    errorMessage:
                        error.response?.data?.message ||
                        "Your payment could not be processed at this time.",
                    selectedIds,
                },
            })
        } finally {
            setPlacingOrder(false)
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
                        <Link to="/cart" className="chk-step">1. Cart</Link>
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
                        <Link to="/cart" className="chk-primary-btn">BACK TO CART</Link>
                    </div>
                ) : (
                    <div className="chk-grid">
                        {/* Left Column: Address & Payment */}
                        <div className="chk-left">
                            {/* 1. Delivery Address */}
                            <section className="chk-card">
                                <div className="chk-card-head">
                                    <h2><span className="chk-num">1</span> Delivery Address</h2>
                                    <span className="chk-badge-step">STEP 1 OF 2</span>
                                </div>

                                {addresses.length === 0 && !showAddressForm && (
                                    <p className="chk-muted">No saved addresses yet. Add one below to continue.</p>
                                )}

                                <div className="chk-address-list">
                                    {addresses.map((address) => {
                                        const isSelected = selectedAddressId === address._id
                                        return (
                                            <div
                                                key={address._id}
                                                className={`chk-address-box ${isSelected ? "selected" : ""}`}
                                                onClick={() => setSelectedAddressId(address._id)}
                                            >
                                                <div className="chk-address-top">
                                                    <div className="chk-radio-row">
                                                        <input
                                                            type="radio"
                                                            name="selectedAddress"
                                                            checked={isSelected}
                                                            onChange={() => setSelectedAddressId(address._id)}
                                                        />
                                                        <strong>{address.fullName}</strong>
                                                        {address.isDefault && (
                                                            <span className="chk-primary-tag">PRIMARY</span>
                                                        )}
                                                    </div>

                                                    <div className="chk-addr-actions" onClick={(e) => e.stopPropagation()}>
                                                        {!address.isDefault && (
                                                            <button
                                                                type="button"
                                                                className="chk-link-btn"
                                                                onClick={() => handleSetDefault(address._id)}
                                                            >
                                                                Set Default
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="chk-link-btn"
                                                            onClick={() => openEditAddress(address)}
                                                        >
                                                            EDIT
                                                        </button>
                                                    </div>
                                                </div>

                                                <p className="chk-address-text">
                                                    {address.addressLine}, {address.city}, {address.state} - {address.pincode}
                                                </p>
                                                <p className="chk-address-phone">Phone: {address.phone}</p>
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
                                    <form className="chk-addr-form" onSubmit={handleSaveAddress}>
                                        <h3>{editingAddressId ? "Edit Address" : "Add New Address"}</h3>
                                        <div className="chk-form-row">
                                            <input
                                                type="text"
                                                placeholder="Full Name"
                                                required
                                                value={addressForm.fullName}
                                                onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Phone Number"
                                                required
                                                value={addressForm.phone}
                                                onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="House No, Street, Landmark"
                                            required
                                            value={addressForm.addressLine}
                                            onChange={(e) => setAddressForm({ ...addressForm, addressLine: e.target.value })}
                                        />
                                        <div className="chk-form-row">
                                            <input
                                                type="text"
                                                placeholder="City"
                                                required
                                                value={addressForm.city}
                                                onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                                            />
                                            <input
                                                type="text"
                                                placeholder="State"
                                                required
                                                value={addressForm.state}
                                                onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Pincode"
                                                required
                                                value={addressForm.pincode}
                                                onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                                            />
                                        </div>
                                        <label className="chk-checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={addressForm.isDefault}
                                                onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                                            />
                                            <span>Set as default address</span>
                                        </label>
                                        <div className="chk-form-actions">
                                            <button type="submit" className="chk-primary-btn" disabled={savingAddress}>
                                                {savingAddress ? "SAVING..." : "SAVE ADDRESS"}
                                            </button>
                                            <button
                                                type="button"
                                                className="chk-outline-btn"
                                                onClick={() => setShowAddressForm(false)}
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
                                    <h2><span className="chk-num">2</span> Payment Method</h2>
                                    <span className="chk-badge-step">STEP 2 OF 2</span>
                                </div>

                                <div className="chk-payment-box selected">
                                    <div className="chk-radio-row">
                                        <input type="radio" checked readOnly />
                                        <strong>Cash on Delivery (COD)</strong>
                                    </div>
                                    <p className="chk-address-text">
                                        Pay in cash when your luxury fragrance is delivered. No extra charge.
                                    </p>
                                </div>
                            </section>
                        </div>

                        {/* Right Column: Order Summary */}
                        <aside className="chk-summary-card">
                            <div className="chk-summary-head">
                                <h2>Order Summary</h2>
                                <Link to="/cart" className="chk-link-btn">Edit Cart</Link>
                            </div>

                            <div className="chk-items-list">
                                {summary.items.map((item) => (
                                    <div key={item.cartItemId} className="chk-item-row">
                                        <img src={item.imageUrl} alt={item.name} />
                                        <div className="chk-item-info">
                                            <h4>{item.name}</h4>
                                            <span>{item.size} • Qty: {item.quantity}</span>
                                        </div>
                                        <div className="chk-item-price">₹{item.itemTotal}</div>
                                    </div>
                                ))}
                            </div>

                            <div className="chk-totals">
                                <div className="chk-total-row">
                                    <span>Subtotal ({summary.items.length} items)</span>
                                    <span>₹{summary.subtotal}</span>
                                </div>
                                {summary.discount > 0 && (
                                    <div className="chk-total-row chk-discount">
                                        <span>Product Discount</span>
                                        <span>-₹{summary.discount}</span>
                                    </div>
                                )}
                                <div className="chk-total-row">
                                    <span>Tax (18%)</span>
                                    <span>₹{summary.taxAmount}</span>
                                </div>
                                <div className="chk-total-row">
                                    <span>Shipping</span>
                                    <span>{summary.shippingFee === 0 ? "FREE" : `₹${summary.shippingFee}`}</span>
                                </div>
                                <div className="chk-grand-total">
                                    <div>
                                        <strong>Total</strong>
                                        <small>Including taxes & applicable charges</small>
                                    </div>
                                    <strong>₹{summary.total}</strong>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="chk-primary-btn chk-full"
                                disabled={placingOrder || !selectedAddressId}
                                onClick={handlePlaceOrder}
                            >
                                {placingOrder ? "PLACING ORDER..." : `PLACE ORDER — ₹${summary.total} →`}
                            </button>
                        </aside>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    )
}

export default CheckoutPage