import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import api from "../../../services/api"
import ProfileLayout from "../../userProfile/components/ProfileLayout"
import DebouncedSearch from "../../../components/common/DebouncedSearch"
import "./Order.css"

const ORDERS_PER_PAGE = 5

function OrderPage() {
    const [orders, setOrders] = useState([])
    const [searchText, setSearchText] = useState("")
    const [searchKey, setSearchKey] = useState(0)
    const [currentPage, setCurrentPage] = useState(1)
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState("")

    useEffect(() => {
        let isMounted = true

        const fetchOrders = async () => {
            try {
                const response = await api.get(
                    `/orders?search=${encodeURIComponent(searchText)}`
                )
                if (isMounted) {
                    setOrders(response.data.orders || [])
                    setErrorMsg("")
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMsg(error.response?.data?.message || "Failed to load orders")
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
        setLoading(true)
        setSearchText(value)
        setCurrentPage(1)
    }

    const handleClearSearch = () => {
        setLoading(true)
        setSearchText("")
        setSearchKey((prev) => prev + 1)
        setCurrentPage(1)
    }

    const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE))
    const startIndex = (currentPage - 1) * ORDERS_PER_PAGE
    const paginatedOrders = orders.slice(startIndex, startIndex + ORDERS_PER_PAGE)

    return (
        <ProfileLayout
            title="My Orders"
            subtitle="Track, manage, cancel, or download invoices for your orders."
        >
            <div className="profile-card-section">
                <div className="ord-search-form">
                    <DebouncedSearch
                        key={searchKey}
                        placeholder="Search by Order ID or Perfume..."
                        onSearch={handleDebouncedSearch}
                    />
                    {searchText && (
                        <button
                            type="button"
                            className="ord-btn-outline"
                            onClick={handleClearSearch}
                        >
                            CLEAR
                        </button>
                    )}
                </div>

                {errorMsg && <div className="ord-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="ord-empty">Loading your orders...</div>
                ) : paginatedOrders.length === 0 ? (
                    <div className="ord-empty">
                        <p>No orders found.</p>
                        <Link to="/shop" className="ord-btn-primary">EXPLORE FRAGRANCES</Link>
                    </div>
                ) : (
                    <>
                        <div className="ord-list">
                            {paginatedOrders.map((order) => (
                                <div key={order._id} className="ord-card">
                                    <div className="ord-card-top">
                                        <div>
                                            <span className="ord-id">#{order.orderNumber}</span>
                                            <span className="ord-date">
                                                Ordered on{" "}
                                                {new Date(order.createdAt).toLocaleDateString("en-IN", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </span>
                                        </div>
                                        <span className={`ord-status ord-status-${order.status.replace(/\s+/g, "-")}`}>
                                            {order.status.toUpperCase()}
                                        </span>
                                    </div>

                                    <div className="ord-card-items">
                                        {order.items.map((item) => (
                                            <div key={item._id} className="ord-mini-item">
                                                <img src={item.imageUrl} alt={item.name} />
                                                <div>
                                                    <strong>{item.name}</strong>
                                                    <span>{item.size} × {item.quantity}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="ord-card-bottom">
                                        <div className="ord-total">
                                            <span>Total:</span>
                                            <strong>₹{order.total}</strong>
                                        </div>
                                        <Link to={`/orders/${order._id}`} className="ord-btn-primary">
                                            VIEW DETAILS
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="ord-pagination">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage(currentPage - 1)}
                                >
                                    &larr; PREVIOUS
                                </button>

                                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        className={currentPage === pageNum ? "active" : ""}
                                        onClick={() => setCurrentPage(pageNum)}
                                    >
                                        {pageNum}
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setCurrentPage(currentPage + 1)}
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