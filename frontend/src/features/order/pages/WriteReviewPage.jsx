import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../services/api'
import ProfileLayout from '../../userProfile/components/ProfileLayout'
import './Order.css'

function WriteReviewPage() {
    const { orderId } = useParams()
    const navigate = useNavigate()

    const [orderItems, setOrderItems] = useState([])
    const [selectedProductId, setSelectedProductId] = useState('')
    const [existingReviews, setExistingReviews] = useState({})
    const [rating, setRating] = useState(0)
    const [hoverRating, setHoverRating] = useState(0)
    const [comment, setComment] = useState('')
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    useEffect(() => {
        const fetchOrderAndReviews = async () => {
            try {
                const [orderRes, reviewRes] = await Promise.all([
                    api.get(`/orders/${orderId}`),
                    api.get(`/reviews/order/${orderId}`)
                ])

                const order = orderRes.data.order
                const eligibleItems = (order?.items || []).filter(
                    (item) =>
                        item.status !== 'cancelled' &&
                        item.status !== 'returned'
                )
                setOrderItems(eligibleItems)

                const reviewMap = {}
                ;(reviewRes.data.reviews || []).forEach((rev) => {
                    reviewMap[rev.productId] = rev
                })
                setExistingReviews(reviewMap)

                if (eligibleItems.length > 0) {
                    const firstProductId = eligibleItems[0].productId
                    setSelectedProductId(firstProductId)
                    if (reviewMap[firstProductId]) {
                        setRating(reviewMap[firstProductId].rating)
                        setComment(reviewMap[firstProductId].comment)
                    }
                }
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message ||
                        'Failed to load order details'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchOrderAndReviews()
    }, [orderId])

    const handleSelectProduct = (productId) => {
        setSelectedProductId(productId)
        setErrorMsg('')
        setSuccessMsg('')
        const savedReview = existingReviews[productId]
        setRating(savedReview ? savedReview.rating : 0)
        setComment(savedReview ? savedReview.comment : '')
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (!selectedProductId) return

        if (rating < 1 || rating > 5) {
            setErrorMsg('Please select a star rating')
            return
        }

        if (!comment.trim()) {
            setErrorMsg('Please write your review before submitting')
            return
        }

        setSubmitting(true)
        setErrorMsg('')
        setSuccessMsg('')

        try {
            await api.post('/reviews', {
                orderId,
                productId: selectedProductId,
                rating,
                comment: comment.trim()
            })

            setSuccessMsg('Thank you! Your review has been submitted.')
            setTimeout(() => {
                navigate(`/orders/${orderId}`)
            }, 1200)
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to submit review'
            )
        } finally {
            setSubmitting(false)
        }
    }

    const selectedItem = orderItems.find(
        (item) => item.productId === selectedProductId
    )

    return (
        <ProfileLayout>
            <div className="ord-review-container">
                <span className="ord-review-eyebrow">YOUR REVIEW</span>
                <h1 className="ord-review-title">Write a Review</h1>
                <p className="ord-review-subtitle">
                    Share your thoughts and feedback with our fragrance atelier
                    community.
                </p>

                {loading ? (
                    <div className="ord-empty">Loading order products...</div>
                ) : orderItems.length === 0 ? (
                    <div className="ord-empty">
                        No eligible delivered products found to review in this
                        order.
                    </div>
                ) : (
                    <>
                        {/* Product Selection / Summary Card */}
                        <div className="ord-review-product-list">
                            {orderItems.map((item) => (
                                <button
                                    key={item._id}
                                    type="button"
                                    className={`ord-review-product-card ${
                                        selectedProductId === item.productId
                                            ? 'active'
                                            : ''
                                    }`}
                                    onClick={() =>
                                        handleSelectProduct(item.productId)
                                    }
                                >
                                    <img src={item.imageUrl} alt={item.name} />
                                    <div className="ord-review-product-info">
                                        <h3>{item.name}</h3>
                                        <p>
                                            Size: {item.size} | Qty:{' '}
                                            {item.quantity}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Review Form Card */}
                        {selectedItem && (
                            <form
                                className="ord-review-form-card"
                                onSubmit={handleSubmit}
                            >
                                <h4 className="ord-review-form-heading">
                                    ADD A NEW REVIEW
                                </h4>

                                <div className="ord-review-selected-header">
                                    <img
                                        src={selectedItem.imageUrl}
                                        alt={selectedItem.name}
                                    />
                                    <div>
                                        <h3>{selectedItem.name}</h3>
                                        <p>Size: {selectedItem.size}</p>
                                    </div>
                                </div>

                                <div className="ord-review-field">
                                    <label className="ord-review-label">
                                        YOUR RATING *
                                    </label>
                                    <div className="ord-review-stars">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                className={`ord-star-btn ${
                                                    star <=
                                                    (hoverRating || rating)
                                                        ? 'filled'
                                                        : ''
                                                }`}
                                                onClick={() => setRating(star)}
                                                onMouseEnter={() =>
                                                    setHoverRating(star)
                                                }
                                                onMouseLeave={() =>
                                                    setHoverRating(0)
                                                }
                                                aria-label={`Rate ${star} star`}
                                            >
                                                ★
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="ord-review-field">
                                    <label
                                        className="ord-review-label"
                                        htmlFor="review-comment"
                                    >
                                        YOUR REVIEW *
                                    </label>
                                    <textarea
                                        id="review-comment"
                                        className="ord-review-textarea"
                                        rows="5"
                                        maxLength={500}
                                        placeholder="Tell us about your experience with this fragrance..."
                                        value={comment}
                                        onChange={(e) =>
                                            setComment(e.target.value)
                                        }
                                    />
                                    <div className="ord-review-char-count">
                                        {comment.length}/500
                                    </div>
                                </div>

                                {errorMsg && (
                                    <div className="ord-alert">{errorMsg}</div>
                                )}
                                {successMsg && (
                                    <div className="ord-success-alert">
                                        {successMsg}
                                    </div>
                                )}

                                <div className="ord-review-actions">
                                    <button
                                        type="submit"
                                        className="ord-btn-primary"
                                        disabled={submitting}
                                    >
                                        {submitting
                                            ? 'SUBMITTING...'
                                            : 'SUBMIT REVIEW'}
                                    </button>
                                    <button
                                        type="button"
                                        className="ord-btn-outline"
                                        onClick={() =>
                                            navigate(`/orders/${orderId}`)
                                        }
                                    >
                                        CANCEL
                                    </button>
                                </div>
                            </form>
                        )}
                    </>
                )}
            </div>
        </ProfileLayout>
    )
}

export default WriteReviewPage
