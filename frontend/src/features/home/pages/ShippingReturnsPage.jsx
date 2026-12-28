import { Link } from 'react-router-dom'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './AboutUsPage.css'
import './FooterPage.css'

function ShippingReturnsPage() {
    return (
        <div className="about-page">
            <Navbar />

            <div className="about-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>SHIPPING &amp; RETURNS</span>
            </div>

            <section className="about-hero-banner">
                <h1>Shipping &amp; Returns</h1>
                <p>CAREFULLY PACKAGED FRAGRANCES DELIVERED WITH CONFIDENCE</p>
            </section>

            <main className="about-container">
                <section className="fp-card">
                    <h2>Shipping Information</h2>
                    <div className="fp-info-grid">
                        <div className="fp-mini-box">
                            <h4>Processing Time</h4>
                            <p>
                                Orders are packed and dispatched within 24–48
                                business hours.
                            </p>
                        </div>
                        <div className="fp-mini-box">
                            <h4>Delivery Timeline</h4>
                            <p>
                                Standard delivery takes 3–6 business days across
                                India.
                            </p>
                        </div>
                        <div className="fp-mini-box">
                            <h4>Free Shipping</h4>
                            <p>
                                Complimentary shipping on orders above ₹1,499
                                (₹99 below ₹1,499).
                            </p>
                        </div>
                        <div className="fp-mini-box">
                            <h4>Order Tracking</h4>
                            <p>
                                Track live order and return updates anytime from
                                My Orders.
                            </p>
                        </div>
                    </div>
                </section>

                <section className="fp-card fp-card--blue">
                    <h2>Returns &amp; Refunds Policy</h2>
                    <p>
                        We want you to love every YUMERA fragrance. If your
                        order arrives damaged, incorrect, or you wish to request
                        a return, please review our policy below:
                    </p>
                    <ul>
                        <li>
                            Returns can be requested within{' '}
                            <strong>2 days of delivery</strong> from your My
                            Orders page.
                        </li>
                        <li>
                            Items must be unused, sealed, and in their original
                            luxury packaging.
                        </li>
                        <li>
                            Once our team verifies and approves the pickup,
                            refunds for paid orders are credited directly to
                            your <strong>Yumera Wallet</strong>.
                        </li>
                        <li>
                            Cancelled paid orders are refunded immediately to
                            your Yumera Wallet.
                        </li>
                    </ul>
                </section>

                <section className="fp-card fp-card--white">
                    <h2>Need Help With an Order?</h2>
                    <p>
                        Have a question about delivery or a return request?
                        Reach out to our concierge team.
                    </p>
                    <Link to="/contact-us" className="fp-btn">
                        CONTACT SUPPORT →
                    </Link>
                </section>
            </main>

            <Footer />
        </div>
    )
}

export default ShippingReturnsPage
