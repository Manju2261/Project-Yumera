import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './Order.css'

const TRACKING_STEPS = [
    { key: 'pending', label: 'Order Placed', sub: 'Confirmed' },
    { key: 'processing', label: 'Processing', sub: 'Preparing' },
    { key: 'shipped', label: 'Shipped', sub: 'On the way' },
    {
        key: 'out for delivery',
        label: 'Out for Delivery',
        sub: 'Arriving soon'
    },
    { key: 'delivered', label: 'Delivered', sub: 'Completed' }
]

const RETURN_TRACKING_STEPS = [
    { key: 'return requested', label: 'Return Requested', sub: 'Under review' },
    {
        key: 'return approved',
        label: 'Return Approved',
        sub: 'Pickup scheduled'
    },
    { key: 'picked up', label: 'Picked Up', sub: 'In transit back' },
    {
        key: 'refund processing',
        label: 'Refund Processing',
        sub: 'Initiating refund'
    },
    { key: 'refunded', label: 'Refunded', sub: 'Completed' }
]

const ALL_RETURN_STATUSES = [
    'return requested',
    'return approved',
    'return rejected',
    'picked up',
    'refund processing',
    'refunded',
    'returned'
]

const CANCEL_REASONS = [
    'Changed my mind',
    'Found a better price elsewhere',
    'Ordered by mistake',
    'Delivery taking too long',
    'Wrong size or fragrance selected',
    'Other'
]

const RETURN_REASONS = [
    'Received damaged or leaking bottle',
    'Wrong product delivered',
    'Fragrance not as expected',
    'Item missing from package',
    'Quality issue',
    'Other'
]

function OrderDetailsPage() {
    const { orderId } = useParams()
    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    // Action Modal State (cancelOrder | cancelItem | returnOrder)
    const [actionModal, setActionModal] = useState(null)
    const [reasonText, setReasonText] = useState('')
    const [customReasonText, setCustomReasonText] = useState('')
    const [selectedCancelIds, setSelectedCancelIds] = useState([])
    const [itemReasons, setItemReasons] = useState({})
    const [customItemReasons, setCustomItemReasons] = useState({})
    const [modalError, setModalError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        const loadOrderDetails = async () => {
            setLoading(true)
            setErrorMsg('')
            try {
                const response = await api.get(`/orders/${orderId}`)
                setOrder(response.data.order)
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message ||
                        'Failed to load order details'
                )
            } finally {
                setLoading(false)
            }
        }

        loadOrderDetails()
    }, [orderId])

    const handleDownloadInvoice = async () => {
        setErrorMsg('')
        try {
            const response = await api.get(`/orders/${orderId}/invoice`, {
                responseType: 'blob'
            })
            const blobUrl = window.URL.createObjectURL(
                new Blob([response.data])
            )
            const link = document.createElement('a')
            link.href = blobUrl
            link.setAttribute('download', `invoice-${order.orderNumber}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(blobUrl)
        } catch {
            setErrorMsg('Unable to download invoice right now')
        }
    }

    const openModal = (type, itemId = null) => {
        setActionModal({ type, itemId })
        setReasonText('')
        setCustomReasonText('')
        setModalError('')
        setErrorMsg('')
        setSuccessMsg('')

        if (
            (type === 'cancelOrder' || type === 'returnOrder') &&
            order?.items
        ) {
            const activeIds = order.items
                .filter(
                    (item) =>
                        item.status !== 'cancelled' &&
                        item.status !== 'returned'
                )
                .map((item) => item._id)
            setSelectedCancelIds(activeIds)
            setItemReasons({})
            setCustomItemReasons({})
        }
    }

    const handleToggleCancelItem = (itemId) => {
        setSelectedCancelIds((prev) =>
            prev.includes(itemId)
                ? prev.filter((id) => id !== itemId)
                : [...prev, itemId]
        )
    }

    const handleItemReasonChange = (itemId, value) => {
        setItemReasons((prev) => ({
            ...prev,
            [itemId]: value
        }))
        if (value !== 'Other') {
            setCustomItemReasons((prev) => ({
                ...prev,
                [itemId]: ''
            }))
        }
    }

    const handleCustomItemReasonChange = (itemId, value) => {
        setCustomItemReasons((prev) => ({
            ...prev,
            [itemId]: value
        }))
    }

    const resolveReason = (selected, customText) => {
        return selected === 'Other'
            ? (customText || '').trim()
            : (selected || '').trim()
    }

    const validateReasonInput = (selected, customText, isRequired) => {
        if (selected === 'Other') {
            const trimmed = (customText || '').trim()
            if (!trimmed) return 'Please write your reason when selecting Other'
            if (trimmed.length < 5)
                return 'Reason must be at least 5 characters'
            if (trimmed.length > 300)
                return 'Reason cannot exceed 300 characters'
            return ''
        }
        if (isRequired && !(selected || '').trim()) {
            return 'Please select a reason for every selected product'
        }
        return ''
    }

    const handleConfirmAction = async (event) => {
        event.preventDefault()
        if (!actionModal) return
        setModalError('')

        const isBulkAction =
            actionModal.type === 'cancelOrder' ||
            actionModal.type === 'returnOrder'
        if (isBulkAction && selectedCancelIds.length === 0) {
            setModalError('Please select at least one product')
            return
        }

        if (actionModal.type === 'cancelOrder') {
            for (const id of selectedCancelIds) {
                const msg = validateReasonInput(
                    itemReasons[id],
                    customItemReasons[id],
                    false
                )
                if (msg) {
                    setModalError(msg)
                    return
                }
            }
        } else if (actionModal.type === 'cancelItem') {
            const msg = validateReasonInput(reasonText, customReasonText, false)
            if (msg) {
                setModalError(msg)
                return
            }
        } else if (actionModal.type === 'returnOrder') {
            for (const id of selectedCancelIds) {
                const msg = validateReasonInput(
                    itemReasons[id],
                    customItemReasons[id],
                    true
                )
                if (msg) {
                    setModalError(msg)
                    return
                }
            }
        }

        setSubmitting(true)
        setErrorMsg('')
        try {
            let response
            if (actionModal.type === 'cancelOrder') {
                const itemsPayload = selectedCancelIds.map((id) => ({
                    itemId: id,
                    reason: resolveReason(
                        itemReasons[id],
                        customItemReasons[id]
                    )
                }))
                response = await api.patch(`/orders/${orderId}/cancel`, {
                    items: itemsPayload
                })
            } else if (actionModal.type === 'cancelItem') {
                response = await api.patch(
                    `/orders/${orderId}/items/${actionModal.itemId}/cancel`,
                    { reason: resolveReason(reasonText, customReasonText) }
                )
            } else if (actionModal.type === 'returnOrder') {
                const itemsPayload = selectedCancelIds.map((id) => ({
                    itemId: id,
                    reason: resolveReason(
                        itemReasons[id],
                        customItemReasons[id]
                    )
                }))
                response = await api.patch(`/orders/${orderId}/return`, {
                    items: itemsPayload
                })
            }

            setOrder(response.data.order)
            setSuccessMsg(response.data.message || 'Order updated successfully')
            setActionModal(null)
        } catch (error) {
            setErrorMsg(error.response?.data?.message || 'Action failed')
        } finally {
            setSubmitting(false)
        }
    }

    const canCancel = order && ['pending', 'processing'].includes(order.status)
    const canReturn = order && order.status === 'delivered'

    return (
        <div className="ord-page">
            <Navbar />

            <main className="ord-container">
                <div className="ord-detail-top">
                    <Link to="/orders" className="ord-back-link">
                        ← Back to My Orders
                    </Link>

                    {order && (
                        <button
                            type="button"
                            className="ord-btn-primary"
                            onClick={handleDownloadInvoice}
                        >
                            DOWNLOAD INVOICE (PDF)
                        </button>
                    )}
                </div>

                {errorMsg && <div className="ord-alert">{errorMsg}</div>}
                {successMsg && <div className="ord-success">{successMsg}</div>}

                {loading ? (
                    <div className="ord-empty">Loading order details...</div>
                ) : !order ? (
                    <div className="ord-empty">Order not found.</div>
                ) : (
                    <>
                        {order.status !== 'cancelled' && (
                            <div className="ord-tracker-card">
                                {order.status === 'return rejected' ? (
                                    <>
                                        <div className="ord-track-step done line-done">
                                            <div className="ord-track-circle">
                                                ✓
                                            </div>
                                            <span className="ord-track-label">
                                                Return Requested
                                            </span>
                                            <span className="ord-track-sub">
                                                Submitted
                                            </span>
                                        </div>
                                        <div className="ord-track-step done">
                                            <div className="ord-track-circle">
                                                ✕
                                            </div>
                                            <span className="ord-track-label">
                                                Return Rejected
                                            </span>
                                            <span className="ord-track-sub">
                                                {order.returnRejectionReason ||
                                                    'Rejected'}
                                            </span>
                                        </div>
                                    </>
                                ) : (
                                    (ALL_RETURN_STATUSES.includes(order.status)
                                        ? RETURN_TRACKING_STEPS
                                        : TRACKING_STEPS
                                    ).map((step, index, stepsList) => {
                                        const currentIndex =
                                            order.status === 'returned'
                                                ? RETURN_TRACKING_STEPS.length -
                                                  1
                                                : stepsList.findIndex(
                                                      (s) =>
                                                          s.key === order.status
                                                  )
                                        const isCompleted =
                                            index <= currentIndex
                                        const isLineDone = index < currentIndex
                                        const placedDate = new Date(
                                            order.createdAt
                                        ).toLocaleDateString('en-IN', {
                                            day: 'numeric',
                                            month: 'short'
                                        })

                                        return (
                                            <div
                                                key={step.key}
                                                className={`ord-track-step ${isCompleted ? 'done' : ''} ${isLineDone ? 'line-done' : ''}`}
                                            >
                                                <div className="ord-track-circle">
                                                    {isCompleted ? '✓' : '•'}
                                                </div>
                                                <span className="ord-track-label">
                                                    {step.label}
                                                </span>
                                                <span className="ord-track-sub">
                                                    {index === 0 &&
                                                    stepsList === TRACKING_STEPS
                                                        ? placedDate
                                                        : step.sub}
                                                </span>
                                            </div>
                                        )
                                    })
                                )}
                            </div>
                        )}

                        <div className="ord-detail-grid">
                            {/* Left: Items List */}
                            <section className="ord-detail-card">
                                <div className="ord-card-top">
                                    <div>
                                        <h1>#{order.orderNumber}</h1>
                                        <span className="ord-date">
                                            Placed on{' '}
                                            {new Date(
                                                order.createdAt
                                            ).toLocaleDateString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                    <span
                                        className={`ord-status ord-status-${order.status.replace(/\s+/g, '-')}`}
                                    >
                                        {order.status.toUpperCase()}
                                    </span>
                                </div>

                                {order.cancellationReason && (
                                    <p className="ord-reason-note">
                                        <strong>Cancellation Reason:</strong>{' '}
                                        {order.cancellationReason}
                                    </p>
                                )}
                                {order.returnReason && (
                                    <p className="ord-reason-note">
                                        <strong>Return Reason:</strong>{' '}
                                        {order.returnReason}
                                    </p>
                                )}
                                {order.returnRejectionReason && (
                                    <p className="ord-reason-note">
                                        <strong>
                                            Return Rejection Reason:
                                        </strong>{' '}
                                        {order.returnRejectionReason}
                                    </p>
                                )}

                                <div className="ord-detail-items">
                                    {order.items.map((item) => (
                                        <div
                                            key={item._id}
                                            className="ord-detail-item"
                                        >
                                            <img
                                                src={item.imageUrl}
                                                alt={item.name}
                                            />
                                            <div className="ord-detail-item-info">
                                                <h3>{item.name}</h3>
                                                <p>
                                                    Size: {item.size} • Qty:{' '}
                                                    {item.quantity}
                                                </p>
                                                <p>
                                                    Price:{' '}
                                                    {item.originalPrice >
                                                        item.price && (
                                                        <del
                                                            style={{
                                                                color: '#94a3b8',
                                                                marginRight:
                                                                    '6px'
                                                            }}
                                                        >
                                                            ₹
                                                            {item.originalPrice}
                                                        </del>
                                                    )}
                                                    ₹{item.price} ×{' '}
                                                    {item.quantity} ={' '}
                                                    <strong>
                                                        ₹
                                                        {item.price *
                                                            item.quantity}
                                                    </strong>
                                                </p>
                                                {(item.status === 'cancelled' ||
                                                    ALL_RETURN_STATUSES.includes(
                                                        item.status
                                                    )) && (
                                                    <span
                                                        className={`ord-item-badge ord-status-${item.status.replace(/\s+/g, '-')}`}
                                                    >
                                                        {item.status.toUpperCase()}
                                                    </span>
                                                )}
                                                {(item.cancellationReason ||
                                                    item.returnReason) && (
                                                    <p className="ord-small-reason">
                                                        Reason:{' '}
                                                        {item.returnReason ||
                                                            item.cancellationReason}
                                                    </p>
                                                )}
                                            </div>

                                            {canCancel &&
                                                item.status !== 'cancelled' && (
                                                    <button
                                                        type="button"
                                                        className="ord-btn-danger-outline"
                                                        onClick={() =>
                                                            openModal(
                                                                'cancelItem',
                                                                item._id
                                                            )
                                                        }
                                                    >
                                                        Cancel Item
                                                    </button>
                                                )}
                                        </div>
                                    ))}
                                </div>

                                {/* Order-level Actions */}
                                <div className="ord-actions-bar">
                                    {canCancel && (
                                        <button
                                            type="button"
                                            className="ord-btn-danger"
                                            onClick={() =>
                                                openModal('cancelOrder')
                                            }
                                        >
                                            CANCEL ENTIRE ORDER
                                        </button>
                                    )}
                                    {canReturn && (
                                        <>
                                            <button
                                                type="button"
                                                className="ord-btn-outline"
                                                onClick={() =>
                                                    openModal('returnOrder')
                                                }
                                            >
                                                RETURN ORDER
                                            </button>
                                            <Link
                                                to={`/orders/${order._id}/review`}
                                                className="ord-btn-primary"
                                            >
                                                WRITE REVIEW
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </section>

                            {/* Right: Address & Price Summary */}
                            <aside className="ord-detail-side">
                                <div className="ord-detail-card">
                                    <h2>Delivery Address</h2>
                                    <p>
                                        <strong>
                                            {order.shippingAddress.fullName}
                                        </strong>
                                    </p>
                                    <p>{order.shippingAddress.addressLine}</p>
                                    <p>
                                        {order.shippingAddress.city},{' '}
                                        {order.shippingAddress.state} -{' '}
                                        {order.shippingAddress.pincode}
                                    </p>
                                    <p>Phone: {order.shippingAddress.phone}</p>
                                </div>

                                <div className="ord-detail-card">
                                    <h2>Payment Summary</h2>
                                    <div className="ord-sum-row">
                                        <span>Payment Method</span>
                                        <span>
                                            {order.paymentMethod === 'COD'
                                                ? 'Cash on Delivery'
                                                : order.paymentMethod}
                                        </span>
                                    </div>
                                    <div className="ord-sum-row">
                                        <span>Payment Status</span>
                                        <span
                                            style={{
                                                textTransform: 'capitalize',
                                                fontWeight: 600
                                            }}
                                        >
                                            {order.paymentStatus || 'pending'}
                                        </span>
                                    </div>
                                    {order.couponDiscount > 0 && (
                                        <div className="ord-sum-row ord-green">
                                            <span>
                                                Coupon ({order.couponCode})
                                            </span>
                                            <span>
                                                -₹{order.couponDiscount}
                                            </span>
                                        </div>
                                    )}
                                    <div className="ord-sum-row">
                                        <span>Original Price (Subtotal)</span>
                                        <span>₹{order.subtotal}</span>
                                    </div>
                                    {order.discount > 0 && (
                                        <>
                                            <div className="ord-sum-row ord-green">
                                                <span>Offer Discount</span>
                                                <span>-₹{order.discount}</span>
                                            </div>
                                            <div className="ord-sum-row">
                                                <span>Offer Price</span>
                                                <span>
                                                    ₹
                                                    {order.subtotal -
                                                        order.discount}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    <div className="ord-sum-row">
                                        <span>Tax (GST)</span>
                                        <span>₹{order.taxAmount || 0}</span>
                                    </div>
                                    <div className="ord-sum-row">
                                        <span>Shipping</span>
                                        <span>
                                            {order.shippingFee === 0
                                                ? 'FREE'
                                                : `₹${order.shippingFee}`}
                                        </span>
                                    </div>
                                    <div className="ord-sum-total">
                                        <span>Grand Total (Tax Incl.)</span>
                                        <strong>₹{order.total}</strong>
                                    </div>
                                </div>
                            </aside>
                        </div>
                    </>
                )}

                {/* Simple Modal for Cancel / Return Reason */}
                {actionModal && (
                    <div className="ord-modal-backdrop">
                        <form
                            className="ord-modal"
                            onSubmit={handleConfirmAction}
                            noValidate
                        >
                            <h3>
                                {actionModal.type === 'returnOrder'
                                    ? 'Return Order Products'
                                    : actionModal.type === 'cancelItem'
                                      ? 'Cancel Product'
                                      : 'Cancel Order Products'}
                            </h3>

                            {actionModal.type === 'cancelOrder' ||
                            actionModal.type === 'returnOrder' ? (
                                <div className="ord-cancel-list">
                                    <p>
                                        {actionModal.type === 'returnOrder'
                                            ? 'Uncheck any product you want to keep:'
                                            : 'Uncheck any product you want to keep:'}
                                    </p>
                                    {order.items
                                        .filter(
                                            (item) =>
                                                item.status !== 'cancelled' &&
                                                item.status !== 'returned'
                                        )
                                        .map((item) => {
                                            const isChecked =
                                                selectedCancelIds.includes(
                                                    item._id
                                                )
                                            return (
                                                <div
                                                    key={item._id}
                                                    className="ord-cancel-item"
                                                >
                                                    <label className="ord-cancel-check">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() =>
                                                                handleToggleCancelItem(
                                                                    item._id
                                                                )
                                                            }
                                                        />
                                                        <img
                                                            src={item.imageUrl}
                                                            alt={item.name}
                                                            className="ord-cancel-thumb"
                                                        />
                                                        <span>
                                                            <strong>
                                                                {item.name}
                                                            </strong>{' '}
                                                            ({item.size} &times;{' '}
                                                            {item.quantity})
                                                        </span>
                                                    </label>
                                                    {isChecked && (
                                                        <>
                                                            <select
                                                                className="ord-cancel-reason-input"
                                                                required={
                                                                    actionModal.type ===
                                                                    'returnOrder'
                                                                }
                                                                value={
                                                                    itemReasons[
                                                                        item._id
                                                                    ] || ''
                                                                }
                                                                onChange={(e) =>
                                                                    handleItemReasonChange(
                                                                        item._id,
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                            >
                                                                <option value="">
                                                                    {actionModal.type ===
                                                                    'returnOrder'
                                                                        ? 'Select return reason (Required)'
                                                                        : 'Select cancellation reason (Optional)'}
                                                                </option>
                                                                {(actionModal.type ===
                                                                'returnOrder'
                                                                    ? RETURN_REASONS
                                                                    : CANCEL_REASONS
                                                                ).map(
                                                                    (
                                                                        reason
                                                                    ) => (
                                                                        <option
                                                                            key={
                                                                                reason
                                                                            }
                                                                            value={
                                                                                reason
                                                                            }
                                                                        >
                                                                            {
                                                                                reason
                                                                            }
                                                                        </option>
                                                                    )
                                                                )}
                                                            </select>

                                                            {itemReasons[
                                                                item._id
                                                            ] === 'Other' && (
                                                                <textarea
                                                                    rows="2"
                                                                    maxLength={
                                                                        300
                                                                    }
                                                                    className="ord-cancel-reason-input"
                                                                    placeholder="Write your reason here (min 5 characters)..."
                                                                    value={
                                                                        customItemReasons[
                                                                            item
                                                                                ._id
                                                                        ] || ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleCustomItemReasonChange(
                                                                            item._id,
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                />
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )
                                        })}
                                </div>
                            ) : (
                                <>
                                    <p>Reason for cancellation (Optional):</p>
                                    <select
                                        className="ord-cancel-reason-input"
                                        value={reasonText}
                                        onChange={(e) => {
                                            setReasonText(e.target.value)
                                            if (e.target.value !== 'Other') {
                                                setCustomReasonText('')
                                            }
                                        }}
                                    >
                                        <option value="">
                                            Select cancellation reason
                                            (Optional)
                                        </option>
                                        {CANCEL_REASONS.map((reason) => (
                                            <option key={reason} value={reason}>
                                                {reason}
                                            </option>
                                        ))}
                                    </select>

                                    {reasonText === 'Other' && (
                                        <textarea
                                            rows="3"
                                            maxLength={300}
                                            placeholder="Write your reason here (min 5 characters)..."
                                            value={customReasonText}
                                            onChange={(e) =>
                                                setCustomReasonText(
                                                    e.target.value
                                                )
                                            }
                                        />
                                    )}
                                </>
                            )}

                            {modalError && (
                                <p className="ord-alert">{modalError}</p>
                            )}

                            <div className="ord-modal-actions">
                                <button
                                    type="submit"
                                    className="ord-btn-danger"
                                    disabled={submitting}
                                >
                                    {submitting ? 'SUBMITTING...' : 'CONFIRM'}
                                </button>
                                <button
                                    type="button"
                                    className="ord-btn-outline"
                                    onClick={() => setActionModal(null)}
                                >
                                    CLOSE
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
            <Footer />
        </div>
    )
}

export default OrderDetailsPage
