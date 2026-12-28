import { Link, useLocation } from 'react-router-dom'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './Checkout.css'

function OrderFailedPage() {
    const location = useLocation()
    const errorMessage = location.state?.errorMessage
    const selectedIds = location.state?.selectedIds || []

    return (
        <div className="chk-page">
            <Navbar />

            <main className="chk-success-wrap">
                <div className="chk-success-card">
                    {/* Failed SVG Illustration matching OrderSuccessPage */}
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
                                fill="#FEF2F2"
                                stroke="#E5C99B"
                                strokeWidth="2.5"
                            />
                            <circle cx="42" cy="42" r="30" fill="#991B1B" />
                            <path
                                d="M33 33L51 51M51 33L33 51"
                                stroke="#FAF8F4"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                            />
                        </svg>
                    </div>

                    <span className="chk-eyebrow">ORDER NOT PLACED</span>
                    <h1>Payment Unsuccessful</h1>
                    <p className="chk-success-msg">
                        {errorMessage ||
                            'Your payment could not be processed at this time. Your order has not been placed.'}
                    </p>

                    <div className="chk-success-meta">
                        <div>
                            <span>Order Status</span>
                            <strong>Order Not Placed</strong>
                        </div>
                        <div>
                            <span>Cart Items</span>
                            <strong>Still Saved</strong>
                        </div>
                    </div>

                    <div className="chk-success-actions">
                        <Link
                            to="/checkout"
                            state={{ selectedIds }}
                            className="chk-primary-btn"
                        >
                            TRY AGAIN
                        </Link>
                        <Link to="/cart" className="chk-outline-btn">
                            BACK TO CART
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default OrderFailedPage
