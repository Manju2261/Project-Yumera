import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../../services/api'
import ProfileLayout from '../../userProfile/components/ProfileLayout'
import DebouncedSearch from '../../../components/common/DebouncedSearch'
import './Order.css'

const ORDERS_PER_PAGE = 5

function OrderPage() {
    const navigate = useNavigate()
    const [orders, setOrders] = useState([])
    const [searchText, setSearchText] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [currentPage, setCurrentPage] = useState(1)
    const [loading, setLoading] = useState(true)
    const [buyingOrderId, setBuyingOrderId] = useState(null)
    const [errorMsg, setErrorMsg] = useState('')

    useEffect(() => {
        let isMounted = true

        const fetchOrders = async () => {
            try {
                const response = await api.get(
                    `/orders?search=${encodeURIComponent(searchText)}`
                )
                if (isMounted) {
                    setOrders(response.data.orders || [])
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
    }, [searchText])

    const handleDebouncedSearch = (value) => {
        if (value === searchText) return
        setLoading(true)
        setSearchText(value)
        setCurrentPage(1)
    }

    const handleBuyAgain = async (order) => {
        setBuyingOrderId(order._id)
        setErrorMsg('')
        let addedCount = 0

        for (const item of order.items || []) {
            try {
                await api.post('/cart/add', {
                    productId: item.productId,
                    variantId: item.variantId,
                    quantity: item.quantity
                })
                addedCount += 1
            } catch (error) {
                console.error('Buy again failed for item:', item.name, error)
            }
        }

        setBuyingOrderId(null)

        if (addedCount > 0) {
            window.dispatchEvent(new Event('updateNavbarCounts'))
            navigate('/cart')
        } else {
            setErrorMsg(
                'Could not add items from this order to cart. They may be out of stock.'
            )
        }
    }

    const filteredOrders =
        statusFilter === 'all'
            ? orders
            : orders.filter((order) => order.status === statusFilter)

    const totalPages = Math.max(
        1,
        Math.ceil(filteredOrders.length / ORDERS_PER_PAGE)
    )
    const startIndex = (currentPage - 1) * ORDERS_PER_PAGE
    const paginatedOrders = filteredOrders.slice(
        startIndex,
        startIndex + ORDERS_PER_PAGE
    )

    return (
        <ProfileLayout
            title="My Orders"
            subtitle="Track, manage, cancel, or download invoices for your orders."
        >
            <div className="profile-card-section">
                <div className="ord-search-form">
                    <DebouncedSearch
                        placeholder="Search by Order ID or Perfume..."
                        onSearch={handleDebouncedSearch}
                    />
                    <select
                        className="ord-status-select"
                        value={statusFilter}
                        onChange={(event) => {
                            setStatusFilter(event.target.value)
                            setCurrentPage(1)
                        }}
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
                        <option value="return approved">Return Approved</option>
                        <option value="return rejected">Return Rejected</option>
                        <option value="picked up">Picked Up</option>
                        <option value="refund processing">
                            Refund Processing
                        </option>
                        <option value="refunded">Refunded</option>
                    </select>
                </div>

                {!loading && (
                    <p className="ord-count-text">
                        Showing {filteredOrders.length}{' '}
                        {filteredOrders.length === 1 ? 'order' : 'orders'}
                        {statusFilter !== 'all'
                            ? ` (${orders.length} total)`
                            : ''}
                    </p>
                )}

                {errorMsg && <div className="ord-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="ord-empty">Loading your orders...</div>
                ) : paginatedOrders.length === 0 ? (
                    <div className="ord-empty">
                        <p>No orders found.</p>
                        <Link to="/shop" className="ord-btn-primary">
                            EXPLORE FRAGRANCES
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="ord-list">
                            {paginatedOrders.map((order) => (
                                <div key={order._id} className="ord-card">
                                    <div className="ord-card-top">
                                        <div>
                                            <span className="ord-id">
                                                #{order.orderNumber}
                                            </span>
                                            <span className="ord-date">
                                                Ordered on{' '}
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

                                    <div className="ord-card-items">
                                        {order.items.map((item) => (
                                            <div
                                                key={item._id}
                                                className="ord-mini-item"
                                            >
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.name}
                                                />
                                                <div>
                                                    <strong>{item.name}</strong>
                                                    <span>
                                                        {item.size} ×{' '}
                                                        {item.quantity}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="ord-card-bottom">
                                        <div className="ord-total">
                                            <span>Total:</span>
                                            <strong>₹{order.total}</strong>
                                        </div>
                                        <div className="ord-card-actions">
                                            <button
                                                type="button"
                                                className="ord-btn-outline"
                                                disabled={
                                                    buyingOrderId === order._id
                                                }
                                                onClick={() =>
                                                    handleBuyAgain(order)
                                                }
                                            >
                                                {buyingOrderId === order._id
                                                    ? 'ADDING...'
                                                    : 'BUY AGAIN'}
                                            </button>
                                            <Link
                                                to={`/orders/${order._id}`}
                                                className="ord-btn-primary"
                                            >
                                                VIEW DETAILS
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="ord-pagination">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() =>
                                        setCurrentPage(currentPage - 1)
                                    }
                                >
                                    &larr; PREVIOUS
                                </button>

                                {Array.from(
                                    { length: totalPages },
                                    (_, index) => index + 1
                                ).map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        className={
                                            currentPage === pageNum
                                                ? 'active'
                                                : ''
                                        }
                                        onClick={() => setCurrentPage(pageNum)}
                                    >
                                        {pageNum}
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() =>
                                        setCurrentPage(currentPage + 1)
                                    }
                                >
                                    NEXT &rarr;
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </ProfileLayout>
    )
}

export default OrderPage
