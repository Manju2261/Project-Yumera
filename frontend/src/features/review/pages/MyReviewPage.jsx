import { useEffect, useState } from 'react'
import api from '../../../services/api'
import ProfileLayout from '../../userProfile/components/ProfileLayout'
import './MyReviews.css'

function MyReviewsPage() {
    const [reviews, setReviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [deletingId, setDeletingId] = useState(null)
    const [errorMsg, setErrorMsg] = useState('')

    useEffect(() => {
        const fetchReviews = async () => {
            try {
                const response = await api.get('/reviews/my')
                setReviews(response.data.reviews || [])
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message || 'Failed to load reviews'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchReviews()
    }, [])

    const handleDeleteReview = async (reviewId) => {
        setDeletingId(reviewId)
        setErrorMsg('')
        try {
            await api.delete(`/reviews/${reviewId}`)
            setReviews((prev) => prev.filter((item) => item._id !== reviewId))
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to delete review'
            )
        } finally {
            setDeletingId(null)
        }
    }

    const formatDate = (dateString) => {
        if (!dateString) return ''
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    }

    return (
        <ProfileLayout>
            <div className="mr-container">
                <span className="mr-eyebrow">MY ACCOUNT</span>
                <h1 className="mr-title">My Reviews</h1>
                <p className="mr-subtitle">
                    Review your olfactive impressions and personal sensory
                    journeys.
                </p>

                <div className="mr-header-bar">
                    <strong>MY REVIEWS</strong>
                    <span>
                        {reviews.length}{' '}
                        {reviews.length === 1 ? 'Review' : 'Reviews'}
                    </span>
                </div>

                {errorMsg && <div className="mr-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="mr-empty">Loading your reviews...</div>
                ) : reviews.length === 0 ? (
                    <div className="mr-empty">
                        You have not written any reviews yet.
                    </div>
                ) : (
                    <div className="mr-list">
                        {reviews.map((review) => {
                            const product = review.productId || {}
                            const productImage =
                                review.productImageUrl ||
                                product.images?.[0] ||
                                ''
                            const purchasedDate = formatDate(
                                review.orderId?.createdAt
                            )
                            const reviewedDate = formatDate(review.createdAt)

                            return (
                                <article key={review._id} className="mr-card">
                                    <div className="mr-card-top">
                                        <div className="mr-product-info">
                                            {productImage && (
                                                <img
                                                    src={productImage}
                                                    alt={
                                                        product.name ||
                                                        'Product'
                                                    }
                                                />
                                            )}
                                            <div>
                                                <h3>
                                                    {product.name ||
                                                        'Fragrance'}
                                                </h3>
                                                {purchasedDate && (
                                                    <p>
                                                        Purchased:{' '}
                                                        {purchasedDate}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            className="mr-delete-btn"
                                            disabled={deletingId === review._id}
                                            onClick={() =>
                                                handleDeleteReview(review._id)
                                            }
                                        >
                                            {deletingId === review._id
                                                ? 'DELETING...'
                                                : '🗑 DELETE'}
                                        </button>
                                    </div>

                                    <div className="mr-card-body">
                                        <div className="mr-stars">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <span
                                                    key={star}
                                                    className={
                                                        star <= review.rating
                                                            ? 'filled'
                                                            : ''
                                                    }
                                                >
                                                    ★
                                                </span>
                                            ))}
                                        </div>

                                        <p className="mr-comment">
                                            &ldquo;{review.comment}&rdquo;
                                        </p>
                                        <span className="mr-reviewed-date">
                                            Reviewed on {reviewedDate}
                                        </span>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}
            </div>
        </ProfileLayout>
    )
}

export default MyReviewsPage
