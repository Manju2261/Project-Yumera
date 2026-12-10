import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import api from "../../../services/api"
import AdminLayout from "../../../layouts/AdminLayout"
import "./AdminOrders.css"

function AdminOrderDetailsPage() {
    const { orderId } = useParams()
    const [order, setOrder] = useState(null)
    const [selectedStatus, setSelectedStatus] = useState("")
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [errorMsg, setErrorMsg] = useState("")
    const [successMsg, setSuccessMsg] = useState("")

    useEffect(() => {
        let isMounted = true

        const fetchOrderDetails = async () => {
            try {
                const response = await api.get(`/admin/orders/${orderId}`)
                if (isMounted) {
                    setOrder(response.data.order)
                    setSelectedStatus(response.data.order.status)
                    setErrorMsg("")
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMsg(error.response?.data?.message || "Failed to load order details")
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

    const handleUpdateStatus = async () => {
        if (!selectedStatus || selectedStatus === order?.status) return

        setUpdating(true)
        setErrorMsg("")
        setSuccessMsg("")
        try {
            const response = await api.patch(`/admin/orders/${orderId}/status`, {
                status: selectedStatus,
            })
            setOrder(response.data.order)
            setSelectedStatus(response.data.order.status)
            setSuccessMsg("Order status updated successfully")
        } catch (error) {
            setErrorMsg(error.response?.data?.message || "Failed to update status")
        } finally {
            setUpdating(false)
        }
    }

    const formatStatusClass = (status) => {
        return `ao-status-pill ao-status-${(status || "").replace(/\s+/g, "-")}`
    }

    const formatDate = (dateValue) => {
        if (!dateValue) return "Pending"
        return new Date(dateValue).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const isLocked = order?.status === "cancelled" || order?.status === "returned"

    return (
        <AdminLayout>
            <div className="ao-container">
                <div className="ao-details-top">
                    <Link to="/admin/orders" className="ao-back-link">
                        &larr; Back to Orders
                    </Link>
                    <span className="ao-breadcrumb">ORDERS / ORDER DETAILS</span>
                </div>

                {errorMsg && <div className="ao-alert">{errorMsg}</div>}
                {successMsg && <div className="ao-success">{successMsg}</div>}

                {loading ? (
                    <div className="ao-table-card">
                        <div className="ao-empty">Loading order details...</div>
                    </div>
                ) : !order ? (
                    <div className="ao-table-card">
                        <div className="ao-empty">Order not found.</div>
                    </div>
                ) : (
                    <>
                        {/* Top Header + Status Update Controls */}
                        <div className="ao-detail-header">
                            <div>
                                <h1 className="ao-title">ORDER DETAILS</h1>
                                <p className="ao-subtitle">
                                    View and manage customer order details, payment, and delivery status.
                                </p>
                            </div>

                            <div className="ao-header-actions">
                                <select
                                    className="ao-select"
                                    value={selectedStatus}
                                    onChange={(event) => setSelectedStatus(event.target.value)}
                                    disabled={isLocked || updating}
                                >
                                    <option value="pending">Pending</option>
                                    <option value="shipped">Shipped</option>
                                    <option value="out for delivery">Out for Delivery</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>

                                <button
                                    type="button"
                                    className="ao-update-btn"
                                    disabled={isLocked || updating || selectedStatus === order.status}
                                    onClick={handleUpdateStatus}
                                >
                                    {updating ? "UPDATING..." : "UPDATE STATUS"}
                                </button>
                            </div>
                        </div>

                        {/* Top 5-Column Summary Bar */}
                        <div className="ao-summary-strip">
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">ORDER ID</span>
                                <strong className="ao-strip-value">#{order.orderNumber}</strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">ORDER DATE</span>
                                <strong className="ao-strip-value">{formatDate(order.createdAt)}</strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">PAYMENT METHOD</span>
                                <strong className="ao-strip-value">
                                    {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
                                </strong>
                                <span className="ao-strip-sub">{order.paymentStatus}</span>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">TOTAL AMOUNT</span>
                                <strong className="ao-strip-value">
                                    ₹{Number(order.total || 0).toLocaleString("en-IN")}
                                </strong>
                            </div>
                            <div className="ao-strip-item">
                                <span className="ao-strip-label">ORDER STATUS</span>
                                <div>
                                    <span className={formatStatusClass(order.status)}>
                                        {order.status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Main 2-Column Layout */}
                        <div className="ao-details-layout">
                            {/* Left Column: Order Items Table + Price Breakdown */}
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
                                    <table className="ao-table">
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
                                                                src={item.imageUrl || "/placeholder.png"}
                                                                alt={item.name}
                                                                className="ao-item-img"
                                                            />
                                                            <div>
                                                                <div className="ao-customer-name">{item.name}</div>
                                                                <span className={formatStatusClass(item.status)}>
                                                                    {item.status}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>{item.size}</td>
                                                    <td>{item.quantity}</td>
                                                    <td>₹{Number(item.price || 0).toLocaleString("en-IN")}</td>
                                                    <td className="ao-amount">
                                                        ₹{Number(item.price * item.quantity).toLocaleString("en-IN")}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="ao-items-footer">
                                    <div className="ao-notes-box">
                                        <p className="ao-info-label">PAYMENT DETAILS</p>
                                        <p className="ao-info-line">
                                            Method:{" "}
                                            <strong>
                                                {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
                                            </strong>
                                        </p>
                                        <p className="ao-info-line">
                                            Payment Status:{" "}
                                            <strong className="ao-strip-sub">{order.paymentStatus}</strong>
                                        </p>
                                        {(order.cancellationReason || order.returnReason) && (
                                            <div className="ao-reason-box">
                                                <strong>
                                                    {order.returnReason ? "Return Reason: " : "Cancellation Reason: "}
                                                </strong>
                                                <span>{order.returnReason || order.cancellationReason}</span>
                                            </div>
                                        )}
                                        {isLocked && (
                                            <p className="ao-locked-note">
                                                Status cannot be changed once order is {order.status}.
                                            </p>
                                        )}
                                    </div>

                                    <div className="ao-price-box">
                                        <div className="ao-summary-row">
                                            <span>Subtotal</span>
                                            <span>₹{Number(order.subtotal || 0).toLocaleString("en-IN")}</span>
                                        </div>
                                        <div className="ao-summary-row ao-text-green">
                                            <span>Discount</span>
                                            <span>-₹{Number(order.discount || 0).toLocaleString("en-IN")}</span>
                                        </div>
                                        <div className="ao-summary-row">
                                            <span>Shipping</span>
                                            <span className={order.shippingFee === 0 ? "ao-text-green" : ""}>
                                                {order.shippingFee === 0 ? "Free" : `₹${order.shippingFee}`}
                                            </span>
                                        </div>
                                        <div className="ao-summary-row">
                                            <span>Tax</span>
                                            <span>₹{Number(order.taxAmount || 0).toLocaleString("en-IN")}</span>
                                        </div>
                                        <div className="ao-summary-row ao-summary-total">
                                            <span>Total</span>
                                            <span className="ao-text-blue">
                                                ₹{Number(order.total || 0).toLocaleString("en-IN")}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Customer, Shipping Address, Timeline */}
                            <div className="ao-details-side">
                                <div className="ao-card">
                                    <h3 className="ao-section-title">CUSTOMER INFORMATION</h3>
                                    <p className="ao-info-label">CUSTOMER NAME</p>
                                    <p className="ao-info-value">
                                        {order.userId?.name || order.shippingAddress?.fullName}
                                    </p>
                                    {order.userId?.email && (
                                        <>
                                            <p className="ao-info-label">EMAIL ADDRESS</p>
                                            <p className="ao-info-value">{order.userId.email}</p>
                                        </>
                                    )}
                                    <p className="ao-info-label">PHONE NUMBER</p>
                                    <p className="ao-info-value">
                                        {order.shippingAddress?.phone || order.userId?.phone || "—"}
                                    </p>
                                </div>

                                <div className="ao-card">
                                    <h3 className="ao-section-title">SHIPPING ADDRESS</h3>
                                    <p className="ao-info-value">{order.shippingAddress?.fullName}</p>
                                    <p className="ao-info-line ao-address-text">
                                        {order.shippingAddress?.addressLine}
                                        <br />
                                        {order.shippingAddress?.city}, {order.shippingAddress?.state} -{" "}
                                        {order.shippingAddress?.pincode}
                                    </p>
                                    <p className="ao-info-line">
                                        Contact: {order.shippingAddress?.phone}
                                    </p>
                                </div>

                                <div className="ao-card">
                                    <h3 className="ao-section-title">ORDER TIMELINE</h3>
                                    <div className="ao-timeline">
                                        <div className="ao-timeline-item done">
                                            <span className="ao-dot" />
                                            <div>
                                                <strong>Order Placed</strong>
                                                <p>{formatDate(order.createdAt)}</p>
                                            </div>
                                        </div>
                                        <div className={`ao-timeline-item ${order.shippedAt ? "done" : ""}`}>
                                            <span className="ao-dot" />
                                            <div>
                                                <strong>Shipped</strong>
                                                <p>{formatDate(order.shippedAt)}</p>
                                            </div>
                                        </div>
                                        <div className={`ao-timeline-item ${order.deliveredAt ? "done" : ""}`}>
                                            <span className="ao-dot" />
                                            <div>
                                                <strong>Delivered</strong>
                                                <p>{formatDate(order.deliveredAt)}</p>
                                            </div>
                                        </div>
                                        {order.cancelledAt && (
                                            <div className="ao-timeline-item cancelled">
                                                <span className="ao-dot" />
                                                <div>
                                                    <strong>Cancelled</strong>
                                                    <p>{formatDate(order.cancelledAt)}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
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