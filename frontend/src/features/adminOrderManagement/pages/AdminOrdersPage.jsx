import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import api from "../../../services/api"
import AdminLayout from "../../../layouts/AdminLayout"
import DebouncedSearch from "../../../components/common/DebouncedSearch"
import "./AdminOrders.css"

function AdminOrdersPage() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState("")

    const [searchText, setSearchText] = useState("")
    const [searchKey, setSearchKey] = useState(0)
    const [statusFilter, setStatusFilter] = useState("all")
    const [sortOrder, setSortOrder] = useState("newest")
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalOrders, setTotalOrders] = useState(0)

    useEffect(() => {
        let isMounted = true

        const fetchOrders = async () => {
            try {
                const response = await api.get("/admin/orders", {
                    params: {
                        page: currentPage,
                        limit: 8,
                        search: searchText,
                        status: statusFilter,
                        sort: sortOrder,
                    },
                })

                if (isMounted) {
                    setOrders(response.data.orders || [])
                    setTotalPages(response.data.totalPages || 1)
                    setTotalOrders(response.data.totalOrders || 0)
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
        setSearchText("")
        setSearchKey((prev) => prev + 1)
        setStatusFilter("all")
        setSortOrder("newest")
        setCurrentPage(1)
    }

    const handlePageChange = (pageNumber) => {
        setLoading(true)
        setCurrentPage(pageNumber)
    }

    const formatStatusClass = (status) => {
        return `ao-status-pill ao-status-${status.replace(/\s+/g, "-")}`
    }

    return (
        <AdminLayout>
            <div className="ao-container">
                <div className="ao-header">
                    <div>
                        <span className="ao-breadcrumb">ADMINISTRATION / ORDERS</span>
                        <h1 className="ao-title">ORDER MANAGEMENT</h1>
                        <p className="ao-subtitle">View and manage all customer orders.</p>
                    </div>
                </div>

                {/* Search, Filter, Sort & Clear */}
                <div className="ao-toolbar">
                    <DebouncedSearch
                        key={searchKey}
                        className="ao-search-input"
                        placeholder="Search by Order ID, Customer Name or Email..."
                        onSearch={handleDebouncedSearch}
                    />

                    <div className="ao-filters">
                        <select
                            className="ao-select"
                            value={statusFilter}
                            onChange={handleStatusChange}
                        >
                            <option value="all">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="out for delivery">Out for Delivery</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="returned">Returned</option>
                        </select>

                        <select
                            className="ao-select"
                            value={sortOrder}
                            onChange={handleSortChange}
                        >
                            <option value="newest">Date: Newest First</option>
                            <option value="oldest">Date: Oldest First</option>
                            <option value="amount_high">Amount: High to Low</option>
                            <option value="amount_low">Amount: Low to High</option>
                        </select>

                        {(searchText || statusFilter !== "all" || sortOrder !== "newest") && (
                            <button
                                type="button"
                                className="ao-clear-btn"
                                onClick={handleClearFilters}
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {errorMsg && <div className="ao-alert">{errorMsg}</div>}

                {/* Orders Table */}
                <div className="ao-table-card">
                    {loading ? (
                        <div className="ao-empty">Loading orders...</div>
                    ) : orders.length === 0 ? (
                        <div className="ao-empty">No orders found matching your filters.</div>
                    ) : (
                        <>
                            <div className="ao-table-wrap">
                                <table className="ao-table">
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
                                        {orders.map((order) => (
                                            <tr key={order._id}>
                                                <td className="ao-order-id">#{order.orderNumber}</td>
                                                <td>
                                                    <div className="ao-customer-name">
                                                        {order.userId?.name || order.shippingAddress?.fullName || "Customer"}
                                                    </div>
                                                    <div className="ao-customer-email">
                                                        {order.userId?.email || "—"}
                                                    </div>
                                                </td>
                                                <td>
                                                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    })}
                                                </td>
                                                <td className="ao-amount">
                                                    ₹{Number(order.total || 0).toLocaleString("en-IN")}
                                                </td>
                                                <td>
                                                    {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
                                                </td>
                                                <td>
                                                    <span className={formatStatusClass(order.status)}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <Link
                                                        to={`/admin/orders/${order._id}`}
                                                        className="ao-view-btn"
                                                    >
                                                        View &rsaquo;
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="ao-pagination-bar">
                                <span className="ao-pagination-info">
                                    Showing {orders.length} of {totalOrders} orders
                                </span>

                                <div className="ao-pagination-controls">
                                    <button
                                        type="button"
                                        className="ao-page-btn"
                                        disabled={currentPage === 1}
                                        onClick={() => handlePageChange(currentPage - 1)}
                                    >
                                        Previous
                                    </button>

                                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNum) => (
                                        <button
                                            key={pageNum}
                                            type="button"
                                            className={`ao-page-btn ${currentPage === pageNum ? "active" : ""}`}
                                            onClick={() => handlePageChange(pageNum)}
                                        >
                                            {pageNum}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="ao-page-btn"
                                        disabled={currentPage === totalPages}
                                        onClick={() => handlePageChange(currentPage + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AdminLayout>
    )
}

export default AdminOrdersPage