import { Link } from "react-router-dom"
import Navbar from "../../../components/common/Navbar"
import Footer from "../../../components/common/Footer"
import "./AboutUsPage.css"
import "./FooterPage.css"

const TERMS_SECTIONS = [
    {
        id: "acceptance",
        title: "1. Acceptance of Terms",
        body: "By accessing or shopping on YUMERA, you agree to comply with these Terms of Service and all applicable laws and regulations.",
    },
    {
        id: "accounts",
        title: "2. User Accounts",
        body: "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.",
    },
    {
        id: "pricing",
        title: "3. Products, Pricing & Offers",
        body: "All prices are listed in INR (₹). Product offers, category offers, and coupons are subject to validity, minimum order requirements, and availability.",
    },
    {
        id: "orders",
        title: "4. Orders, Cancellations & Refunds",
        body: "Orders can be cancelled before shipment. Refunds for paid orders (Razorpay or Wallet) are credited to your Yumera Wallet as per our Shipping & Returns policy.",
    },
    {
        id: "ip",
        title: "5. Intellectual Property",
        body: "All YUMERA branding, logos, product photography, and website content belong exclusively to YUMERA and may not be reproduced without permission.",
    },
]

function TermsOfServicePage() {
    return (
        <div className="about-page">
            <Navbar />

            <div className="about-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>TERMS OF SERVICE</span>
            </div>

            <section className="about-hero-banner">
                <h1>Terms of Service</h1>
                <p>CLEAR GUIDELINES FOR SHOPPING WITH YUMERA</p>
            </section>

            <main className="about-container">
                <div className="fp-layout">
                    <aside className="fp-sidebar">
                        <h3>Sections</h3>
                        <ul className="fp-toc-list">
                            {TERMS_SECTIONS.map((sec) => (
                                <li key={sec.id}>
                                    <a href={`#${sec.id}`}>{sec.title}</a>
                                </li>
                            ))}
                        </ul>
                    </aside>

                    <div className="fp-content">
                        {TERMS_SECTIONS.map((sec, index) => (
                            <section
                                key={sec.id}
                                id={sec.id}
                                className={`fp-card ${index % 2 === 1 ? "fp-card--white" : ""}`}
                            >
                                <h2>{sec.title}</h2>
                                <p>{sec.body}</p>
                            </section>
                        ))}
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default TermsOfServicePage