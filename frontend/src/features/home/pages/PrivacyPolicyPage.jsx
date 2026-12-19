import { Link } from "react-router-dom"
import Navbar from "../../../components/common/Navbar"
import Footer from "../../../components/common/Footer"
import "./AboutUsPage.css"
import "./FooterPage.css"

const SECTIONS = [
    {
        id: "collect",
        title: "1. Information We Collect",
        body: "When you create an account, browse our fragrances, or place an order on YUMERA, we collect basic personal details such as your name, email address, phone number, and delivery addresses.",
    },
    {
        id: "use",
        title: "2. How We Use Your Information",
        body: "Your information is used strictly to process orders, deliver packages, manage your Yumera Wallet and refunds, send order updates, and improve your shopping experience.",
    },
    {
        id: "payments",
        title: "3. Payment Security",
        body: "Online payments are processed securely through Razorpay. YUMERA does not store your full debit/credit card numbers, CVV, or UPI PINs on our servers.",
    },
    {
        id: "cookies",
        title: "4. Cookies & Sessions",
        body: "We use secure httpOnly cookies solely to keep you safely signed in and protect your account against unauthorized access.",
    },
    {
        id: "rights",
        title: "5. Your Privacy Rights",
        body: "You can view, update, or manage your profile details, saved addresses, and email preferences anytime from your My Account dashboard.",
    },
]

function PrivacyPolicyPage() {
    return (
        <div className="about-page">
            <Navbar />

            <div className="about-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>PRIVACY POLICY</span>
            </div>

            <section className="about-hero-banner">
                <h1>Privacy Policy</h1>
                <p>HOW YUMERA PROTECTS AND RESPECTS YOUR PERSONAL DATA</p>
            </section>

            <main className="about-container">
                <div className="fp-layout">
                    <aside className="fp-sidebar">
                        <h3>Contents</h3>
                        <ul className="fp-toc-list">
                            {SECTIONS.map((sec) => (
                                <li key={sec.id}>
                                    <a href={`#${sec.id}`}>{sec.title}</a>
                                </li>
                            ))}
                        </ul>
                    </aside>

                    <div className="fp-content">
                        {SECTIONS.map((sec, index) => (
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

export default PrivacyPolicyPage