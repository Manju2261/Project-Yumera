import { Link, useLocation, useParams } from 'react-router-dom'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './Checkout.css'

function OrderSuccessPage() {
    const { orderId } = useParams()
    const location = useLocation()
    const order = location.state?.order

    return (
        <div className="chk-page">
            <Navbar />

            <main className="chk-success-wrap">
                <div className="chk-success-card">
                    {/* Simple Luxury SVG Illustration */}
                    <div className="chk-success-icon">
                        <svg
                            width="84"
                            height="84"
                            viewBox="0 0 84 84"
                            fill="none"
                        >
                            <circle
                                cx="42"
                                cy="42"
                                r="40"
                                fill="#FAF8F4"
                                stroke="#E5C99B"
                                strokeWidth="2.5"
                            />
                            <circle cx="42" cy="42" r="30" fill="#0F172A" />
                            <path
                                d="M30 42.5L38.2 50.5L54.5 34"
                                stroke="#E5C99B"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>

                    <span className="chk-eyebrow">ORDER CONFIRMED</span>
                    <h1>Thank You for Your Order!</h1>
                    <p className="chk-success-msg">
                        {order?.paymentMethod === 'RAZORPAY'
                            ? 'Your online payment was received and your luxury fragrance order is confirmed.'
                            : order?.paymentMethod === 'WALLET'
                              ? 'Your order has been paid using your Yumera Wallet and is confirmed.'
                              : 'Your luxury fragrance order has been placed successfully with Cash on Delivery.'}{' '}
                        We will prepare your package with utmost care.
                    </p>

                    {order && (
                        <div className="chk-success-meta">
                            <div>
                                <span>Order ID</span>
                                <strong>#{order.orderNumber}</strong>
                            </div>
                            <div>
                                <span>Total Amount</span>
                                <strong>₹{order.total}</strong>
                            </div>
                        </div>
                    )}

                    <div className="chk-success-actions">
                        <Link
                            to={`/orders/${orderId}`}
                            className="chk-primary-btn"
                        >
                            VIEW ORDER DETAILS
                        </Link>
                        <Link to="/shop" className="chk-outline-btn">
                            CONTINUE SHOPPING
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default OrderSuccessPage
