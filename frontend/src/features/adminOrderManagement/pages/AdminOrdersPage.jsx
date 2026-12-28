import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../services/api'
import AdminLayout from '../../../layouts/AdminLayout'
import DebouncedSearch from '../../../components/common/DebouncedSearch'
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

function AdminOrdersPage() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')
    const [updatingOrderId, setUpdatingOrderId] = useState('')

    const [reasonModal, setReasonModal] = useState({
        open: false,
        orderId: '',
        status: ''
    })
    const [selectedReason, setSelectedReason] = useState('')
    const [customReason, setCustomReason] = useState('')

    const [searchText, setSearchText] = useState('')
    const [searchKey, setSearchKey] = useState(0)
    const [statusFilter, setStatusFilter] = useState('all')
    const [sortOrder, setSortOrder] = useState('newest')
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalOrders, setTotalOrders] = useState(0)

    useEffect(() => {
        let isMounted = true

        const fetchOrders = async () => {
            try {
                const response = await api.get('/admin/orders', {
                    params: {
                        page: currentPage,
                        limit: 6,
                        search: searchText,
                        status: statusFilter,
                        sort: sortOrder
                    }
                })

                if (isMounted) {
                    setOrders(response.data.orders || [])
                    setTotalPages(response.data.totalPages || 1)
                    setTotalOrders(response.data.totalOrders || 0)
                    setErrorMsg('')
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMsg(
                        error.response?.data?.message || 'Failed to load orders'
                    )
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchOrders()

        return () => {
            isMounted = false
        }
    }, [currentPage, searchText, statusFilter, sortOrder])

    const handleDebouncedSearch = useCallback((value) => {
        setLoading(true)
        setSearchText(value)
        setCurrentPage(1)
    }, [])

    const handleStatusChange = (event) => {
        setLoading(true)
        setStatusFilter(event.target.value)
        setCurrentPage(1)
    }

    const handleSortChange = (event) => {
        setLoading(true)
        setSortOrder(event.target.value)
        setCurrentPage(1)
    }

    const handleClearFilters = () => {
        setLoading(true)
        setSearchText('')
        setSearchKey((prev) => prev + 1)
        setStatusFilter('all')
        setSortOrder('newest')
        setCurrentPage(1)
    }

    const handlePageChange = (pageNumber) => {
        setLoading(true)
        setCurrentPage(pageNumber)
    }

    const formatStatusClass = (status) => {
        return `ao-status-pill ao-status-${status.replace(/\s+/g, '-')}`
    }

    const submitStatusUpdate = async (orderId, newStatus, reason = '') => {
        setUpdatingOrderId(orderId)
        setErrorMsg('')
        try {
            const response = await api.patch(
                `/admin/orders/${orderId}/status`,
                {
                    status: newStatus,
                    reason
                }
            )
            const updatedOrder = response.data.order
            setOrders((prevOrders) =>
                prevOrders.map((item) =>
                    item._id === orderId
                        ? { ...item, status: updatedOrder.status }
                        : item
                )
            )
            setReasonModal({ open: false, orderId: '', status: '' })
            setSelectedReason('')
            setCustomReason('')
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to update order status'
            )
        } finally {
            setUpdatingOrderId('')
        }
    }

    const handleTableStatusChange = (orderId, currentStatus, newStatus) => {
        if (!newStatus || newStatus === currentStatus) return

        if (newStatus === 'cancelled' || newStatus === 'return rejected') {
            setSelectedReason('')
            setCustomReason('')
            setReasonModal({ open: true, orderId, status: newStatus })
            return
        }

        submitStatusUpdate(orderId, newStatus)
    }

    const finalModalReason =
        selectedReason === 'Other' ? customReason.trim() : selectedReason.trim()
    const modalReasonOptions =
        reasonModal.status === 'return rejected'
            ? REJECT_REASONS
            : CANCEL_REASONS

    return (
        <AdminLayout>
            <div className="admin-users-page">
                <div className="admin-page-header">
                    <h1>Order Management</h1>
                    <p>View and manage all customer orders.</p>
                </div>

                {/* Search, Filter, Sort & Clear */}
                <div className="category-toolbar">
                    <div className="category-filters-group">
                        <div className="admin-search-box" style={{ margin: 0 }}>
                            <DebouncedSearch
                                key={searchKey}
                                placeholder="Search by Order ID, Customer Name or Email..."
                                onSearch={handleDebouncedSearch}
                            />
                        </div>

                        <select
                            className="category-filter-select"
                            value={statusFilter}
                            onChange={handleStatusChange}
                        >
                            <option value="all">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="out for delivery">
                                Out for Delivery
                            </option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="return requested">
                                Return Requested
                            </option>
                            <option value="return approved">
                                Return Approved
                            </option>
                            <option value="return rejected">
                                Return Rejected
                            </option>
                            <option value="picked up">Picked Up</option>
                            <option value="refund processing">
                                Refund Processing
                            </option>
                            <option value="refunded">Refunded</option>
                        </select>

                        <select
                            className="category-filter-select"
                            value={sortOrder}
                            onChange={handleSortChange}
                        >
                            <option value="newest">Date: Newest First</option>
                            <option value="oldest">Date: Oldest First</option>
                            <option value="amount_high">
                                Amount: High to Low
                            </option>
                            <option value="amount_low">
                                Amount: Low to High
                            </option>
                        </select>

                        {(searchText ||
                            statusFilter !== 'all' ||
                            sortOrder !== 'newest') && (
                            <button
                                type="button"
                                className="admin-clear-btn"
                                onClick={handleClearFilters}
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {errorMsg && <p className="error-message">{errorMsg}</p>}

                {/* Orders Table */}
                <div className="admin-table-card">
                    <table className="admin-table ao-orders-table">
                        <thead>
                            <tr>
                                <th>ORDER ID</th>
                                <th>CUSTOMER</th>
                                <th>DATE</th>
                                <th>AMOUNT</th>
                                <th>PAYMENT METHOD</th>
                                <th>ORDER STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="ao-empty">
                                        Loading orders...
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="ao-empty">
                                        No orders found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => (
                                    <tr key={order._id}>
                                        <td className="ao-order-id">
                                            #{order.orderNumber}
                                        </td>
                                        <td>
                                            <div className="ao-customer-name">
                                                {order.userId?.name ||
                                                    order.shippingAddress
                                                        ?.fullName ||
                                                    'Customer'}
                                            </div>
                                            <div className="ao-customer-email">
                                                {order.userId?.email || '—'}
                                            </div>
                                        </td>
                                        <td>
                                            {new Date(
                                                order.createdAt
                                            ).toLocaleDateString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </td>
                                        <td className="ao-amount">
                                            ₹
                                            {Number(
                                                order.total || 0
                                            ).toLocaleString('en-IN')}
                                        </td>
                                        <td>
                                            {order.paymentMethod === 'COD'
                                                ? 'Cash on Delivery'
                                                : order.paymentMethod}
                                        </td>
                                        <td>
                                            {(() => {
                                                const allowedNext =
                                                    ALLOWED_STATUS_TRANSITIONS[
                                                        order.status
                                                    ] || []
                                                const isLocked =
                                                    allowedNext.length === 0
                                                return (
                                                    <select
                                                        className={`${formatStatusClass(order.status)} ao-table-status-select`}
                                                        value={order.status}
                                                        disabled={
                                                            isLocked ||
                                                            updatingOrderId ===
                                                                order._id
                                                        }
                                                        onChange={(event) =>
                                                            handleTableStatusChange(
                                                                order._id,
                                                                order.status,
                                                                event.target
                                                                    .value
                                                            )
                                                        }
                                                    >
                                                        {STATUS_OPTIONS.map(
                                                            (opt) => {
                                                                const isCurrent =
                                                                    opt.value ===
                                                                    order.status
                                                                const isAllowed =
                                                                    allowedNext.includes(
                                                                        opt.value
                                                                    )
                                                                if (
                                                                    !isCurrent &&
                                                                    !isAllowed &&
                                                                    !isLocked
                                                                ) {
                                                                    return (
                                                                        <option
                                                                            key={
                                                                                opt.value
                                                                            }
                                                                            value={
                                                                                opt.value
                                                                            }
                                                                            disabled
                                                                        >
                                                                            {
                                                                                opt.label
                                                                            }
                                                                        </option>
                                                                    )
                                                                }
                                                                return (
                                                                    <option
                                                                        key={
                                                                            opt.value
                                                                        }
                                                                        value={
                                                                            opt.value
                                                                        }
                                                                        disabled={
                                                                            isCurrent
                                                                        }
                                                                    >
                                                                        {isCurrent
                                                                            ? `${opt.label} (Current)`
                                                                            : opt.label}
                                                                    </option>
                                                                )
                                                            }
                                                        )}
                                                    </select>
                                                )
                                            })()}
                                        </td>
                                        <td>
                                            <Link
                                                to={`/admin/orders/${order._id}`}
                                                className="edit-btn"
                                                style={{
                                                    textDecoration: 'none'
                                                }}
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {!loading && totalPages > 0 && (
                    <div className="admin-pagination">
                        <span>
                            Page {currentPage} of {totalPages} ({totalOrders}{' '}
                            orders)
                        </span>
                        <div className="pagination-controls">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    handlePageChange(currentPage - 1)
                                }
                            >
                                Previous
                            </button>
                            <button
                                type="button"
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    handlePageChange(currentPage + 1)
                                }
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {reasonModal.open && (
                    <div className="ao-modal-backdrop">
                        <div className="ao-modal-box">
                            <h3
                                className="ao-section-title"
                                style={{ marginTop: 0 }}
                            >
                                {reasonModal.status === 'return rejected'
                                    ? 'Return Rejection Reason (Required)'
                                    : 'Cancellation Reason (Required)'}
                            </h3>
                            <select
                                className="category-filter-select ao-full-width"
                                value={selectedReason}
                                onChange={(event) => {
                                    setSelectedReason(event.target.value)
                                    if (event.target.value !== 'Other') {
                                        setCustomReason('')
                                    }
                                }}
                                disabled={Boolean(updatingOrderId)}
                            >
                                <option value="">Select a reason...</option>
                                {modalReasonOptions.map((reason) => (
                                    <option key={reason} value={reason}>
                                        {reason}
                                    </option>
                                ))}
                            </select>

                            {selectedReason === 'Other' && (
                                <>
                                    <textarea
                                        className="ao-select ao-full-width"
                                        style={{ marginTop: '10px' }}
                                        rows="3"
                                        maxLength={300}
                                        placeholder="Write the reason (min 5 characters)..."
                                        value={customReason}
                                        onChange={(event) =>
                                            setCustomReason(event.target.value)
                                        }
                                        disabled={Boolean(updatingOrderId)}
                                    />
                                    {customReason.trim().length > 0 &&
                                        customReason.trim().length < 5 && (
                                            <p
                                                className="error-message"
                                                style={{ marginTop: '6px' }}
                                            >
                                                Reason must be at least 5
                                                characters
                                            </p>
                                        )}
                                </>
                            )}

                            <div className="ao-modal-actions">
                                <button
                                    type="button"
                                    className="admin-clear-btn"
                                    disabled={Boolean(updatingOrderId)}
                                    onClick={() =>
                                        setReasonModal({
                                            open: false,
                                            orderId: '',
                                            status: ''
                                        })
                                    }
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="category-add-btn"
                                    disabled={
                                        !finalModalReason ||
                                        (selectedReason === 'Other' &&
                                            finalModalReason.length < 5) ||
                                        Boolean(updatingOrderId)
                                    }
                                    onClick={() =>
                                        submitStatusUpdate(
                                            reasonModal.orderId,
                                            reasonModal.status,
                                            finalModalReason
                                        )
                                    }
                                >
                                    {updatingOrderId
                                        ? 'Updating...'
                                        : 'Confirm'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    )
}

export default AdminOrdersPage
