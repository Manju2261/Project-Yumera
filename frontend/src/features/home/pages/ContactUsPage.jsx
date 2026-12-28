import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './AboutUsPage.css'
import './FooterPage.css'

const INITIAL_FORM = {
    name: '',
    email: '',
    subject: '',
    message: ''
}

function ContactUsPage() {
    const [form, setForm] = useState(INITIAL_FORM)
    const [errors, setErrors] = useState({})
    const [submitted, setSubmitted] = useState(false)

    const validateField = (fieldName, value) => {
        const trimmed = (value || '').trim()

        if (fieldName === 'name') {
            if (!trimmed) return 'Name is required'
            if (trimmed.length < 3) return 'Name must be at least 3 characters'
            if (trimmed.length > 20) return 'Name cannot exceed 20 characters'
            if (!/^[A-Za-z\s]+$/.test(trimmed))
                return 'Name should contain only letters'
            return ''
        }

        if (fieldName === 'email') {
            if (!trimmed) return 'Email is required'
            if (!/^[a-zA-Z]/.test(trimmed))
                return 'Email must start with a letter'
            if (
                !/^[a-zA-Z][a-zA-Z0-9._%+-]{4,}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
                    trimmed
                )
            ) {
                return 'Email must have at least 5 characters before @ and be a valid format'
            }
            return ''
        }

        if (fieldName === 'subject') {
            if (!trimmed) return 'Subject is required'
            if (trimmed.length < 3)
                return 'Subject must be at least 3 characters'
            if (trimmed.length > 100)
                return 'Subject cannot exceed 100 characters'
            if (!/[A-Za-z]/.test(trimmed)) return 'Subject must contain letters'
            return ''
        }

        if (fieldName === 'message') {
            if (!trimmed) return 'Message is required'
            if (trimmed.length < 10)
                return 'Message must be at least 10 characters'
            if (trimmed.length > 500)
                return 'Message cannot exceed 500 characters'
            if (!/[A-Za-z]/.test(trimmed))
                return 'Message must contain valid text'
            return ''
        }

        return ''
    }

    const handleFieldChange = (fieldName, value) => {
        setForm((prev) => ({ ...prev, [fieldName]: value }))
        if (errors[fieldName]) {
            setErrors((prev) => ({
                ...prev,
                [fieldName]: validateField(fieldName, value)
            }))
        }
    }

    const handleFieldBlur = (fieldName) => {
        setErrors((prev) => ({
            ...prev,
            [fieldName]: validateField(fieldName, form[fieldName])
        }))
    }

    const handleSubmit = (event) => {
        event.preventDefault()
        setSubmitted(false)

        const fields = ['name', 'email', 'subject', 'message']
        const nextErrors = {}
        fields.forEach((field) => {
            const msg = validateField(field, form[field])
            if (msg) nextErrors[field] = msg
        })

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors)
            return
        }

        setErrors({})
        setForm(INITIAL_FORM)
        setSubmitted(true)
    }

    return (
        <div className="about-page">
            <Navbar />

            <div className="about-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>CONTACT US</span>
            </div>

            <section className="about-hero-banner">
                <h1>We&apos;re Here to Help</h1>
                <p>GET IN TOUCH WITH THE YUMERA CONCIERGE TEAM</p>
            </section>

            <main className="about-container">
                <section className="fp-info-grid">
                    <div className="fp-mini-box">
                        <h4>Email Support</h4>
                        <p>support@yumera.com</p>
                    </div>
                    <div className="fp-mini-box">
                        <h4>Phone Concierge</h4>
                        <p>+91 98765 43210</p>
                    </div>
                    <div className="fp-mini-box">
                        <h4>Studio Address</h4>
                        <p>Luxury Studio, Kozhikode, Kerala</p>
                    </div>
                    <div className="fp-mini-box">
                        <h4>Support Hours</h4>
                        <p>Mon – Sat, 9:30 AM – 6:30 PM</p>
                    </div>
                </section>

                <div className="fp-contact-grid">
                    <section className="fp-card fp-card--blue">
                        <h2>Send Us a Message</h2>
                        <p>
                            Whether you need help choosing a signature scent,
                            tracking an order, or checking a refund, our team
                            will respond within 24 hours.
                        </p>
                        <p style={{ marginTop: '14px' }}>
                            Looking for delivery or return timelines?{' '}
                            <Link
                                to="/shipping-returns"
                                style={{ color: '#102a43', fontWeight: 600 }}
                            >
                                View Shipping &amp; Returns →
                            </Link>
                        </p>
                    </section>

                    <section className="fp-card">
                        <h2>Contact Form</h2>
                        {submitted && (
                            <div className="fp-success">
                                Thank you for contacting YUMERA! Our team will
                                get back to you shortly.
                            </div>
                        )}
                        <form onSubmit={handleSubmit} noValidate>
                            <div className="fp-form-group">
                                <label>Full Name *</label>
                                <input
                                    type="text"
                                    maxLength={20}
                                    placeholder="Your name"
                                    value={form.name}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'name',
                                            e.target.value
                                        )
                                    }
                                    onBlur={() => handleFieldBlur('name')}
                                />
                                {errors.name && (
                                    <p className="fp-error">{errors.name}</p>
                                )}
                            </div>

                            <div className="fp-form-group">
                                <label>Email Address *</label>
                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'email',
                                            e.target.value
                                        )
                                    }
                                    onBlur={() => handleFieldBlur('email')}
                                />
                                {errors.email && (
                                    <p className="fp-error">{errors.email}</p>
                                )}
                            </div>

                            <div className="fp-form-group">
                                <label>Subject *</label>
                                <input
                                    type="text"
                                    maxLength={100}
                                    placeholder="Order inquiry, fragrance advice, etc."
                                    value={form.subject}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'subject',
                                            e.target.value
                                        )
                                    }
                                    onBlur={() => handleFieldBlur('subject')}
                                />
                                {errors.subject && (
                                    <p className="fp-error">{errors.subject}</p>
                                )}
                            </div>

                            <div className="fp-form-group">
                                <label>Message *</label>
                                <textarea
                                    rows={4}
                                    maxLength={500}
                                    placeholder="Write your message here..."
                                    value={form.message}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'message',
                                            e.target.value
                                        )
                                    }
                                    onBlur={() => handleFieldBlur('message')}
                                />
                                {errors.message && (
                                    <p className="fp-error">{errors.message}</p>
                                )}
                            </div>

                            <button type="submit" className="fp-btn">
                                SEND MESSAGE →
                            </button>
                        </form>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default ContactUsPage
