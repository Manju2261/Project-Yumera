import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../../services/api'
import AdminLayout from '../../../layouts/AdminLayout'
import './AdminOrders.css'

const STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'out for delivery', label: 'Out for Delivery' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'return requested', label: 'Return Requested' },
    { value: 'return approved', label: 'Return Approved' },
    { value: 'return rejected', label: 'Return Rejected' },
    { value: 'picked up', label: 'Picked Up' },
    { value: 'refund processing', label: 'Refund Processing' },
    { value: 'refunded', label: 'Refunded' }
]

const ALLOWED_STATUS_TRANSITIONS = {
    pending: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['out for delivery', 'cancelled'],
    'out for delivery': ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
    'return requested': ['return approved', 'return rejected'],
    'return approved': ['picked up'],
    'return rejected': [],
    'picked up': ['refund processing'],
    'refund processing': ['refunded'],
    refunded: [],
    returned: []
}

const ORDER_STEPS = [
    { value: 'pending', label: 'Order Placed' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'out for delivery', label: 'Out for Delivery' },
    { value: 'delivered', label: 'Delivered' }
]
const RETURN_STEPS = [
    'return requested',
    'return approved',
    'picked up',
    'refund processing',
    'refunded'
]
const ALL_RETURN_STATUSES = [...RETURN_STEPS, 'return rejected', 'returned']

const CANCEL_REASONS = [
    'Out of stock',
    'Pricing or listing error',
    'Customer requested cancellation',
    'Unable to deliver to address',
    'Damaged or quality issue',
    'Other'
]

const REJECT_REASONS = [
    'Return window expired',
    'Product seal broken or used',
    'Product damaged after delivery',
    'Original packaging or tag missing',
    'Return policy not met',
    'Other'
]

function AdminOrderDetailsPage() {
    const { orderId } = useParams()
    const [order, setOrder] = useState(null)
    const [selectedStatus, setSelectedStatus] = useState('')
    const [cancelReason, setCancelReason] = useState('')
    const [customCancelReason, setCustomCancelReason] = useState('')
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    useEffect(() => {
        let isMounted = true

        const fetchOrderDetails = async () => {
            try {
                const response = await api.get(`/admin/orders/${orderId}`)
                if (isMounted) {
                    setOrder(response.data.order)
                    setSelectedStatus(response.data.order.status)
                    setErrorMsg('')
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMsg(
                        error.response?.data?.message ||
                            'Failed to load order details'
                    )
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchOrderDetails()

        return () => {
            isMounted = false
        }
    }, [orderId])

    const requiresReason =
        selectedStatus === 'cancelled' || selectedStatus === 'return rejected'
    const reasonOptions =
        selectedStatus === 'return rejected' ? REJECT_REASONS : CANCEL_REASONS
    const finalReason =
        cancelReason === 'Other'
            ? customCancelReason.trim()
            : cancelReason.trim()

    const handleUpdateStatus = async () => {
        if (!selectedStatus || selectedStatus === order?.status) return

        if (requiresReason && !finalReason) {
            setErrorMsg(
                selectedStatus === 'return rejected'
                    ? 'Please provide a reason for rejecting this return'
                    : 'Please provide a reason for cancellation'
            )
            return
        }

        if (
            requiresReason &&
            cancelReason === 'Other' &&
            finalReason.length < 5
        ) {
            setErrorMsg('Please write a reason of at least 5 characters')
            return
        }

        setUpdating(true)
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const response = await api.patch(
                `/admin/orders/${orderId}/status`,
                {
                    status: selectedStatus,
                    reason: requiresReason ? finalReason : ''
                }
            )
            setOrder(response.data.order)
            setSelectedStatus(response.data.order.status)
            setCancelReason('')
            setCustomCancelReason('')
            setSuccessMsg('Order status updated successfully')
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to update status'
            )
        } finally {
            setUpdating(false)
        }
    }

    const formatStatusClass = (status) => {
        return `ao-status-pill ao-status-${(status || '').replace(/\s+/g, '-')}`
    }

    const formatDate = (dateValue) => {
        if (!dateValue) return 'Pending'
        return new Date(dateValue).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const hasPendingReturnItem = order?.items?.some(
        (item) => item.status === 'return requested'
    )
    const allowedNextStatuses = order
        ? order.status === 'delivered' && hasPendingReturnItem
            ? ['return approved', 'return rejected']
            : ALLOWED_STATUS_TRANSITIONS[order.status] || []
        : []
    const isLocked = !order || allowedNextStatuses.length === 0

    return (
        <AdminLayout>
            <div className="admin-users-page">
                <div className="ao-details-top">
                    <Link to="/admin/orders" className="ao-back-link">
                        &larr; Back to Orders
                    </Link>
                </div>

                <div className="ao-detail-header">
                    <div className="admin-page-header">
                        <h1>Order Details</h1>
                        <p>
                            View and manage customer order details, payment, and
                            delivery status.
                        </p>
                    </div>

                    {order && (
                        <div className="ao-header-actions">
                            <select
                                className="category-filter-select"
                                value={selectedStatus}
                                onChange={(event) => {
                                    setSelectedStatus(event.target.value)
                                    setErrorMsg('')
                                }}
                                disabled={isLocked || updating}
                            >
                                {STATUS_OPTIONS.map((option) => {
                                    const isCurrent =
                                        option.value === order.status
                                    const isAllowed =
                                        allowedNextStatuses.includes(
                                            option.value
                                        )
                                    const isDisabled = !isCurrent && !isAllowed

                                    return (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                            disabled={isDisabled}
                                            style={{
                                                color: isDisabled
                                                    ? '#94a3b8'
                                                    : '#0f172a',
                                                backgroundColor: isDisabled
                                                    ? '#f1f5f9'
                                                    : '#ffffff',
                                                fontWeight: isAllowed
                                                    ? 600
                                                    : 400
                                            }}
                                        >
                                            {option.label}
                                            {isCurrent ? ' (Current)' : ''}
                                        </option>
                                    )
                                })}
                            </select>

                            <button
                                type="button"
                                className="category-add-btn"
                                disabled={
                                    isLocked ||
                                    updating ||
                                    selectedStatus === order.status ||
                                    (requiresReason && !finalReason)
                                }
                                onClick={handleUpdateStatus}
                            >
                                {updating ? 'Updating...' : 'Update Status'}
                            </button>
                        </div>
                    )}
                </div>

                {order && requiresReason && !isLocked && (
                    <div className="ao-card">
                        <p className="ao-info-label" style={{ marginTop: 0 }}>
                            {selectedStatus === 'return rejected'
                                ? 'RETURN REJECTION REASON (REQUIRED)'
                                : 'CANCELLATION REASON (REQUIRED)'}
                        </p>
                        <select
                            className="category-filter-select ao-full-width"
                            value={cancelReason}
                            onChange={(event) => {
                                setCancelReason(event.target.value)
                                if (event.target.value !== 'Other') {
                                    setCustomCancelReason('')
                                }
                            }}
                            disabled={updating}
                        >
                            <option value="">Select a reason...</option>
                            {reasonOptions.map((reason) => (
                                <option key={reason} value={reason}>
                                    {reason}
                                </option>
                            ))}
                        </select>

                        {cancelReason === 'Other' && (
                            <textarea
                                className="ao-select ao-full-width"
                                style={{ marginTop: '10px' }}
                                rows="3"
                                maxLength={300}
                                placeholder={
                                    selectedStatus === 'return rejected'
                                        ? 'Write the reason for rejecting this return...'
                                        : 'Write the reason for cancelling this order...'
                                }
                                value={customCancelReason}
                                onChange={(event) =>
                                    setCustomCancelReason(event.target.value)
                                }
                                disabled={updating}
                            />
                        )}
                    </div>
                )}

                {errorMsg && <p className="error-message">{errorMsg}</p>}
                {successMsg && <div className="ao-success">{successMsg}</div>}

                {loading ? (
                    <div className="admin-table-card">
                        <div className="ao-empty">Loading order details...</div>
                    </div>
                ) : !order ? (
                    <div className="admin-table-card">
                        <div className="ao-empty">Order not found.</div>
                    </div>
                ) : (
                    <>
                        {/* Top 5-Column Summary Bar */}
                        <div className="ao-summary-strip">
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">ORDER ID</span>
                                <strong className="ao-strip-value">
                                    #{order.orderNumber}
                                </strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">
                                    ORDER DATE
                                </span>
                                <strong className="ao-strip-value">
                                    {formatDate(order.createdAt)}
                                </strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">
                                    PAYMENT METHOD
                                </span>
                                <strong className="ao-strip-value">
                                    {order.paymentMethod === 'COD'
                                        ? 'Cash on Delivery'
                                        : order.paymentMethod}
                                </strong>
                                <span className="ao-strip-sub">
                                    {order.paymentStatus}
                                </span>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">
                                    TOTAL AMOUNT
                                </span>
                                <strong className="ao-strip-value">
                                    ₹
                                    {Number(order.total || 0).toLocaleString(
                                        'en-IN'
                                    )}
                                </strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">
                                    ORDER STATUS
                                </span>
                                <div>
                                    <span
                                        className={formatStatusClass(
                                            order.status
                                        )}
                                    >
                                        {order.status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Main 2-Column Layout */}
                        <div className="ao-details-layout">
                            {/* Left Column: Order Items + Timelines */}
                            <div className="ao-details-main">
                                <div className="ao-card">
                                    <div className="ao-card-top">
                                        <h3 className="ao-section-title">
                                            ORDER ITEMS
                                            <span className="ao-count-badge">
                                                {order.items?.length || 0} items
                                            </span>
                                        </h3>
                                    </div>

                                    <div className="ao-table-wrap">
                                        <table className="admin-table ao-items-table">
                                            <thead>
                                                <tr>
                                                    <th>PRODUCT</th>
                                                    <th>SIZE</th>
                                                    <th>QTY</th>
                                                    <th>PRICE</th>
                                                    <th>TOTAL</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {order.items?.map((item) => (
                                                    <tr key={item._id}>
                                                        <td>
                                                            <div className="ao-product-cell">
                                                                <img
                                                                    src={
                                                                        item.imageUrl ||
                                                                        '/placeholder.png'
                                                                    }
                                                                    alt={
                                                                        item.name
                                                                    }
                                                                    className="ao-item-img"
                                                                />
                                                                <div>
                                                                    <div className="ao-customer-name">
                                                                        {
                                                                            item.name
                                                                        }
                                                                    </div>
                                                                    {(item.status ===
                                                                        'cancelled' ||
                                                                        ALL_RETURN_STATUSES.includes(
                                                                            item.status
                                                                        )) && (
                                                                        <span
                                                                            className={formatStatusClass(
                                                                                item.status
                                                                            )}
                                                                        >
                                                                            {
                                                                                item.status
                                                                            }
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>{item.size}</td>
                                                        <td>{item.quantity}</td>
                                                        <td>
                                                            ₹
                                                            {Number(
                                                                item.price || 0
                                                            ).toLocaleString(
                                                                'en-IN'
                                                            )}
                                                        </td>
                                                        <td className="ao-amount">
                                                            ₹
                                                            {Number(
                                                                item.price *
                                                                    item.quantity
                                                            ).toLocaleString(
                                                                'en-IN'
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="ao-items-footer">
                                        <div className="ao-notes-box">
                                            <p className="ao-info-label">
                                                PAYMENT DETAILS
                                            </p>
                                            <p className="ao-info-line">
                                                Method:{' '}
                                                <strong>
                                                    {order.paymentMethod ===
                                                    'COD'
                                                        ? 'Cash on Delivery'
                                                        : order.paymentMethod}
                                                </strong>
                                            </p>
                                            <p className="ao-info-line">
                                                Payment Status:{' '}
                                                <strong className="ao-strip-sub">
                                                    {order.paymentStatus}
                                                </strong>
                                            </p>
                                            {(order.cancellationReason ||
                                                order.returnReason) && (
                                                <div className="ao-reason-box">
                                                    <strong>
                                                        {order.returnReason
                                                            ? 'Return Reason: '
                                                            : 'Cancellation Reason: '}
                                                    </strong>
                                                    <span>
                                                        {order.returnReason ||
                                                            order.cancellationReason}
                                                    </span>
                                                </div>
                                            )}
                                            {isLocked && (
                                                <p className="ao-locked-note">
                                                    Status cannot be changed
                                                    once order is {order.status}
                                                    .
                                                </p>
                                            )}
                                        </div>

                                        <div className="ao-price-box">
                                            <div className="ao-summary-row">
                                                <span>Subtotal</span>
                                                <span>
                                                    ₹
                                                    {Number(
                                                        order.subtotal || 0
                                                    ).toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                            <div className="ao-summary-row ao-text-green">
                                                <span>Discount</span>
                                                <span>
                                                    -₹
                                                    {Number(
                                                        order.discount || 0
                                                    ).toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                            <div className="ao-summary-row">
                                                <span>Shipping</span>
                                                <span
                                                    className={
                                                        order.shippingFee === 0
                                                            ? 'ao-text-green'
                                                            : ''
                                                    }
                                                >
                                                    {order.shippingFee === 0
                                                        ? 'Free'
                                                        : `₹${order.shippingFee}`}
                                                </span>
                                            </div>
                                            <div className="ao-summary-row">
                                                <span>Tax</span>
                                                <span>
                                                    ₹
                                                    {Number(
                                                        order.taxAmount || 0
                                                    ).toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                            <div className="ao-summary-row ao-summary-total">
                                                <span>Total</span>
                                                <span className="ao-text-blue">
                                                    ₹
                                                    {Number(
                                                        order.total || 0
                                                    ).toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Order Timeline (Moved to Left Column, All 5 Statuses) */}
                                <div className="ao-card">
                                    <h3 className="ao-section-title">
                                        ORDER TIMELINE
                                    </h3>
                                    <div className="ao-timeline">
                                        {order.status === 'cancelled' ? (
                                            <>
                                                <div className="ao-timeline-item done">
                                                    <span className="ao-dot" />
                                                    <div>
                                                        <strong>
                                                            Order Placed
                                                        </strong>
                                                        <p>
                                                            {formatDate(
                                                                order.createdAt
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="ao-timeline-item cancelled">
                                                    <span className="ao-dot" />
                                                    <div>
                                                        <strong>
                                                            Cancelled
                                                        </strong>
                                                        <p>
                                                            {formatDate(
                                                                order.cancelledAt
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            ORDER_STEPS.map((step, index) => {
                                                const currentOrderIndex =
                                                    ALL_RETURN_STATUSES.includes(
                                                        order.status
                                                    ) || order.deliveredAt
                                                        ? ORDER_STEPS.length - 1
                                                        : ORDER_STEPS.findIndex(
                                                              (item) =>
                                                                  item.value ===
                                                                  order.status
                                                          )
                                                const isDone =
                                                    index <= currentOrderIndex

                                                let stepText = isDone
                                                    ? 'Completed'
                                                    : 'Pending'
                                                if (
                                                    step.value === 'pending' &&
                                                    order.createdAt
                                                )
                                                    stepText = formatDate(
                                                        order.createdAt
                                                    )
                                                if (
                                                    step.value === 'shipped' &&
                                                    order.shippedAt
                                                )
                                                    stepText = formatDate(
                                                        order.shippedAt
                                                    )
                                                if (
                                                    step.value ===
                                                        'delivered' &&
                                                    order.deliveredAt
                                                )
                                                    stepText = formatDate(
                                                        order.deliveredAt
                                                    )

                                                return (
                                                    <div
                                                        key={step.value}
                                                        className={`ao-timeline-item ${isDone ? 'done' : ''}`}
                                                    >
                                                        <span className="ao-dot" />
                                                        <div>
                                                            <strong>
                                                                {step.label}
                                                            </strong>
                                                            <p>{stepText}</p>
                                                        </div>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                </div>

                                {/* Return Timeline (Moved to Left Column) */}
                                {ALL_RETURN_STATUSES.includes(order.status) && (
                                    <div className="ao-card">
                                        <h3 className="ao-section-title">
                                            RETURN TIMELINE
                                        </h3>
                                        <div className="ao-timeline">
                                            {order.status ===
                                            'return rejected' ? (
                                                <>
                                                    <div className="ao-timeline-item done">
                                                        <span className="ao-dot" />
                                                        <div>
                                                            <strong>
                                                                Return Requested
                                                            </strong>
                                                            <p>Completed</p>
                                                        </div>
                                                    </div>
                                                    <div className="ao-timeline-item cancelled">
                                                        <span className="ao-dot" />
                                                        <div>
                                                            <strong>
                                                                Return Rejected
                                                            </strong>
                                                            <p>
                                                                {order.returnRejectionReason ||
                                                                    'Rejected by admin'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </>
                                            ) : (
                                                RETURN_STEPS.map(
                                                    (stepKey, index) => {
                                                        const currentIndex =
                                                            order.status ===
                                                            'returned'
                                                                ? RETURN_STEPS.length -
                                                                  1
                                                                : RETURN_STEPS.indexOf(
                                                                      order.status
                                                                  )
                                                        const isDone =
                                                            index <=
                                                            currentIndex
                                                        const label =
                                                            STATUS_OPTIONS.find(
                                                                (opt) =>
                                                                    opt.value ===
                                                                    stepKey
                                                            )?.label || stepKey

                                                        return (
                                                            <div
                                                                key={stepKey}
                                                                className={`ao-timeline-item ${isDone ? 'done' : ''}`}
                                                            >
                                                                <span className="ao-dot" />
                                                                <div>
                                                                    <strong>
                                                                        {label}
                                                                    </strong>
                                                                    <p>
                                                                        {isDone
                                                                            ? 'Completed'
                                                                            : 'Pending'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        )
                                                    }
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Column: Customer & Shipping Address */}
                            <div className="ao-details-side">
                                <div className="ao-card">
                                    <h3 className="ao-section-title">
                                        CUSTOMER INFORMATION
                                    </h3>
                                    <p className="ao-info-label">
                                        CUSTOMER NAME
                                    </p>
                                    <p className="ao-info-value">
                                        {order.userId?.name ||
                                            order.shippingAddress?.fullName}
                                    </p>
                                    {order.userId?.email && (
                                        <>
                                            <p className="ao-info-label">
                                                EMAIL ADDRESS
                                            </p>
                                            <p className="ao-info-value">
                                                {order.userId.email}
                                            </p>
                                        </>
                                    )}
                                    <p className="ao-info-label">
                                        PHONE NUMBER
                                    </p>
                                    <p className="ao-info-value">
                                        {order.shippingAddress?.phone ||
                                            order.userId?.phone ||
                                            '—'}
                                    </p>
                                </div>

                                <div className="ao-card">
                                    <h3 className="ao-section-title">
                                        SHIPPING ADDRESS
                                    </h3>
                                    <p className="ao-info-value">
                                        {order.shippingAddress?.fullName}
                                    </p>
                                    <p className="ao-info-line ao-address-text">
                                        {order.shippingAddress?.addressLine}
                                        <br />
                                        {order.shippingAddress?.city},{' '}
                                        {order.shippingAddress?.state} -{' '}
                                        {order.shippingAddress?.pincode}
                                    </p>
                                    <p className="ao-info-line">
                                        Contact: {order.shippingAddress?.phone}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AdminLayout>
    )
}

export default AdminOrderDetailsPage
