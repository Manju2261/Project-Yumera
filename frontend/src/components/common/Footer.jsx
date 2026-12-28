import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
    return (
        <footer className="yumera-footer">
            <div className="footer-grid">
                <div className="footer-brand">
                    <h2 className="footer-logo">YUMERA</h2>
                    <p className="footer-tagline">The Essence of You.</p>
                    <p className="footer-desc">
                        Timeless French perfumery crafted with uncompromising
                        attention to detail, pure natural extracts, and a
                        signature lasting presence.
                    </p>
                </div>

                <div className="footer-col">
                    <h4>QUICK LINKS</h4>
                    <ul>
                        <li>
                            <Link to="/">Home</Link>
                        </li>
                        <li>
                            <Link to="/shop">Shop All</Link>
                        </li>
                        <li>
                            <Link to="/men">Men</Link>
                        </li>
                        <li>
                            <Link to="/women">Women</Link>
                        </li>
                    </ul>
                </div>

                <div className="footer-col">
                    <h4>CUSTOMER CARE</h4>
                    <ul>
                        <li>
                            <Link to="/shipping-returns">
                                Shipping &amp; Returns
                            </Link>
                        </li>
                        <li>
                            <Link to="/contact-us">Contact Us</Link>
                        </li>
                        <li>
                            <Link to="/privacy-policy">Privacy Policy</Link>
                        </li>
                        <li>
                            <Link to="/terms-of-service">Terms of Service</Link>
                        </li>
                    </ul>
                </div>

                <div className="footer-col">
                    <h4>GET IN TOUCH</h4>
                    <ul className="footer-contact">
                        <li>support@yumera.com</li>
                        <li>+91 98765 43210</li>
                        <li>Luxury Studio, Kozhikode</li>
                    </ul>
                </div>
            </div>

            <div className="footer-bottom">
                <span>
                    © {new Date().getFullYear()} YUMERA Perfumes. All Rights
                    Reserved.
                </span>
                <span>The Essence of You.</span>
            </div>
        </footer>
    )
}

export default Footer
