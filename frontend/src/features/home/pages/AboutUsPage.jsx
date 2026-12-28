import { Link } from 'react-router-dom'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './AboutUsPage.css'

const PHILOSOPHY_ITEMS = [
    {
        title: 'PREMIUM QUALITY',
        description:
            'Only carefully selected fragrances that meet our standards.',
        icon: (
            <svg
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z"
                />
            </svg>
        )
    },
    {
        title: 'AUTHENTIC FRAGRANCES',
        description: 'Products you can shop with confidence.',
        icon: (
            <svg
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
            </svg>
        )
    },
    {
        title: 'TIMELESS ELEGANCE',
        description: 'Scents chosen to remain memorable beyond trends.',
        icon: (
            <svg
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3l2.4 5.2L20 9l-4 4 .9 5.6L12 16l-4.9 2.6.9-5.6-4-4 5.6-.8L12 3z"
                />
            </svg>
        )
    },
    {
        title: 'FOR EVERY YOU',
        description: 'Fragrances for every personality, mood, and moment.',
        icon: (
            <svg
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                />
            </svg>
        )
    }
]

function AboutUsPage() {
    return (
        <div className="about-page">
            <Navbar />

            <div className="about-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>ABOUT US</span>
            </div>

            <section className="about-hero-banner">
                <h1>About YUMERA</h1>
                <p>THE ESSENCE OF YOU — MORE THAN JUST FRAGRANCE</p>
            </section>

            <main className="about-container">
                {/* Section 1: Story Behind Yumera */}
                <section className="about-card-section about-card-section--cream">
                    <div>
                        <div className="about-grid">
                            <div className="about-text">
                                <div className="about-eyebrow">
                                    <span className="about-line" />
                                    <span>THE STORY BEHIND YUMERA</span>
                                </div>
                                <h1>More Than Just Fragrance</h1>
                                <p>
                                    YUMERA was created with a simple belief —
                                    fragrance is more than a scent. It is a
                                    reflection of who you are, how you feel, and
                                    the moments you choose to remember.
                                </p>
                                <p>
                                    Every fragrance has the power to evoke an
                                    emotion, create a memory, and become part of
                                    your identity.
                                </p>
                                <p className="about-italic-note">
                                    Timeless fragrances, thoughtfully chosen for
                                    every you.
                                </p>
                            </div>

                            <div className="about-image-box">
                                <img
                                    src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/hero-banner-clean.png"
                                    alt="YUMERA signature perfume bottle"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 2: Crafted for Your Unique Story */}
                <section className="about-section about-section--white">
                    <div className="about-container">
                        <div className="about-grid about-grid--image-left">
                            <div className="about-image-box">
                                <img
                                    src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/For-women.png"
                                    alt="YUMERA fragrance collection"
                                />
                            </div>

                            <div className="about-text">
                                <div className="about-eyebrow">
                                    <span className="about-line" />
                                    <span>OUR STORY</span>
                                </div>
                                <h2>Crafted for Your Unique Story</h2>
                                <p>
                                    Every fragrance tells a story, and every
                                    person carries one of their own.
                                </p>
                                <p>
                                    At YUMERA, we bring together carefully
                                    selected fragrances designed to complement
                                    different personalities, moods, and moments.
                                </p>
                                <p>
                                    From fresh and effortless scents to deep and
                                    captivating compositions, our collection is
                                    created to help you discover a fragrance
                                    that feels truly yours.
                                </p>

                                <div className="about-highlights">
                                    <div>
                                        <h4>THOUGHTFULLY SELECTED</h4>
                                        <p>
                                            Fragrances chosen with care for
                                            quality and character.
                                        </p>
                                    </div>
                                    <div>
                                        <h4>MADE FOR EVERY YOU</h4>
                                        <p>
                                            Scents for different moods, moments,
                                            and personalities.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 3: Philosophy */}
                <section className="about-section about-section--blue">
                    <div className="about-container">
                        <div className="about-center-head">
                            <div className="about-eyebrow about-eyebrow--center">
                                <span className="about-line" />
                                <span>OUR PHILOSOPHY</span>
                                <span className="about-line" />
                            </div>
                            <h2>Purity in Every Detail</h2>
                            <p>
                                We believe fragrance should be carefully
                                selected, thoughtfully presented, and made to
                                become part of your everyday story.
                            </p>
                        </div>

                        <div className="about-cards-grid">
                            {PHILOSOPHY_ITEMS.map((item) => (
                                <div key={item.title} className="about-card">
                                    <div className="about-card-icon">
                                        {item.icon}
                                    </div>
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Section 4: The Yumera Experience */}
                <section className="about-section about-section--cream">
                    <div className="about-container">
                        <div className="about-grid about-grid--image-left">
                            <div className="about-image-box">
                                <img
                                    src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/For-men.png?v=2"
                                    alt="The YUMERA Experience"
                                />
                            </div>

                            <div className="about-text">
                                <div className="about-eyebrow">
                                    <span className="about-line" />
                                    <span>THE YUMERA EXPERIENCE</span>
                                </div>
                                <h2>A World of Emotions in Every Bottle</h2>
                                <p>
                                    Fragrance is more than what you wear. It is
                                    what you remember, what you feel, and what
                                    becomes part of your story.
                                </p>
                                <p>
                                    Whether you are looking for something fresh
                                    for everyday moments, something floral and
                                    elegant, or a deeper scent for unforgettable
                                    evenings, YUMERA helps you find a fragrance
                                    that feels like you.
                                </p>
                                <Link to="/shop" className="about-cta-btn">
                                    EXPLORE FRAGRANCES →
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 5: Quote */}
                <section className="about-quote-section">
                    <span className="about-quote-line" />
                    <blockquote>
                        “A fragrance is your silent signature — the feeling you
                        leave behind.”
                    </blockquote>
                </section>
            </main>
            <Footer />
        </div>
    )
}

export default AboutUsPage
