import { Link } from 'react-router-dom'
import './ErrorPage.css'

const ERROR_CONTENT = {
    404: {
        eyebrow: 'PAGE NOT FOUND',
        title: 'Lost in the Scent',
        description:
            'The page or fragrance you are looking for may have been moved or no longer exists.',
        primaryLabel: 'Back to Home',
        primaryTo: '/',
        secondaryLabel: 'Explore Shop',
        secondaryTo: '/shop'
    },
    500: {
        eyebrow: 'SERVER ERROR',
        title: 'Something Went Wrong',
        description:
            'We encountered an unexpected issue on our end. Please try again in a moment.',
        primaryLabel: 'Return Home',
        primaryTo: '/',
        isReload: true
    }
}

function ErrorPage({ code = '404' }) {
    const content = ERROR_CONTENT[code] || ERROR_CONTENT['404']

    return (
        <main className="yumera-error-page">
            <div className="yumera-error-card">
                <span className="yumera-error-eyebrow">{content.eyebrow}</span>
                <h1 className="yumera-error-code">{code}</h1>
                <h2 className="yumera-error-title">{content.title}</h2>
                <p className="yumera-error-description">
                    {content.description}
                </p>

                <div className="yumera-error-actions">
                    {content.isReload ? (
                        <button
                            type="button"
                            className="yumera-error-btn-primary"
                            onClick={() => {
                                window.location.href = '/'
                            }}
                        >
                            {content.primaryLabel}
                        </button>
                    ) : (
                        <Link
                            to={content.primaryTo}
                            className="yumera-error-btn-primary"
                        >
                            {content.primaryLabel}
                        </Link>
                    )}

                    {content.secondaryTo && (
                        <Link
                            to={content.secondaryTo}
                            className="yumera-error-btn-secondary"
                        >
                            {content.secondaryLabel}
                        </Link>
                    )}
                </div>
            </div>
        </main>
    )
}

export default ErrorPage
