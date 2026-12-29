import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './ProductDetailsPage.css'

function ProductDetailsPage() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { isAuthenticated } = useSelector((state) => state.auth)

    // Product States
    const [product, setProduct] = useState(null)
    const [relatedProducts, setRelatedProducts] = useState([])
    const [loading, setLoading] = useState(true)

    // Image Gallery State
    const [activeImage, setActiveImage] = useState('')
    const [isZoomed, setIsZoomed] = useState(false)
    const [zoomPosition, setZoomPosition] = useState({
        horizontal: 50,
        vertical: 50
    })

    const handleImageMouseMove = (mouseEvent) => {
        const bounds = mouseEvent.currentTarget.getBoundingClientRect()
        const horizontal =
            ((mouseEvent.clientX - bounds.left) / bounds.width) * 100
        const vertical =
            ((mouseEvent.clientY - bounds.top) / bounds.height) * 100
        setZoomPosition({ horizontal, vertical })
    }

    // Variant, Quantity & Action States
    const [selectedVariant, setSelectedVariant] = useState(null)
    const [quantity, setQuantity] = useState(1)
    const [wishlistItems, setWishlistItems] = useState([])
    const [actionMessage, setActionMessage] = useState('')
    const [reviewData, setReviewData] = useState({
        reviews: [],
        averageRating: 0,
        totalReviews: 0,
        ratingBreakdown: [
            { star: 5, percent: 0 },
            { star: 4, percent: 0 },
            { star: 3, percent: 0 },
            { star: 2, percent: 0 },
            { star: 1, percent: 0 }
        ]
    })

    // ---------------- 1. LOAD PRODUCT DETAILS ----------------
    useEffect(() => {
        const fetchProductDetails = async () => {
            setLoading(true)
            try {
                const [response, reviewRes] = await Promise.all([
                    api.get(`/products/${id}`),
                    api
                        .get(`/reviews/product/${id}`)
                        .catch(() => ({ data: null }))
                ])
                const fetchedProduct = response.data.product
                if (reviewRes.data) {
                    setReviewData({
                        reviews: reviewRes.data.reviews || [],
                        averageRating: reviewRes.data.averageRating || 0,
                        totalReviews: reviewRes.data.totalReviews || 0,
                        ratingBreakdown: reviewRes.data.ratingBreakdown || []
                    })
                }
                setProduct(fetchedProduct)
                setRelatedProducts(response.data.relatedProducts || [])
                setActiveImage(
                    fetchedProduct.images?.[0] || fetchedProduct.imageUrl || ''
                )

                const variants = fetchedProduct.variants || []
                const defaultVariant =
                    variants.find((variant) => variant.stock > 0) ||
                    variants[0] ||
                    null
                setSelectedVariant(defaultVariant)
                setQuantity(1)
                window.scrollTo({ top: 0, behavior: 'smooth' })
            } catch (error) {
                console.error('Product unavailable:', error)
                navigate('/shop', { replace: true })
            } finally {
                setLoading(false)
            }
        }

        fetchProductDetails()
    }, [id, navigate])

    // ---------------- 2. LOAD WISHLIST STATUS ----------------
    useEffect(() => {
        const loadWishlistStatus = async () => {
            if (!isAuthenticated) {
                setWishlistItems([])
                return
            }
            try {
                const response = await api.get('/wishlist')
                setWishlistItems(response.data.items || [])
            } catch {
                setWishlistItems([])
            }
        }

        loadWishlistStatus()
    }, [isAuthenticated, id])

    const inWishlist = Boolean(
        product &&
        wishlistItems.some(
            (item) =>
                item.productId === product._id &&
                (!selectedVariant || item.variantId === selectedVariant._id)
        )
    )

    // ---------------- 3. VARIANT SELECT ----------------
    const handleVariantSelect = (variant) => {
        setSelectedVariant(variant)
        setQuantity(1)
        setActionMessage('')
    }

    // ---------------- 4. ADD TO CART & BUY NOW ----------------
    const handleAddToCart = async (goToCart = false) => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        setActionMessage('')
        try {
            await api.post('/cart/add', {
                productId: product._id,
                variantId: selectedVariant?._id,
                quantity
            })
            window.dispatchEvent(new Event('updateNavbarCounts'))

            if (goToCart) {
                navigate('/cart')
            } else {
                setActionMessage('Added to your shopping bag!')
            }
        } catch (error) {
            setActionMessage(
                error.response?.data?.message || 'Failed to add to bag'
            )
        }
    }

    // ---------------- 5. WISHLIST TOGGLE ----------------
    const handleToggleWishlist = async () => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        setActionMessage('')
        try {
            const response = await api.post('/wishlist/toggle', {
                productId: product._id,
                variantId: selectedVariant?._id
            })
            const refreshed = await api.get('/wishlist')
            setWishlistItems(refreshed.data.items || [])
            window.dispatchEvent(new Event('updateNavbarCounts'))
            setActionMessage(response.data.message || '')
        } catch (error) {
            setActionMessage(
                error.response?.data?.message || 'Wishlist update failed'
            )
        }
    }

    const handleToggleRelatedWishlist = async (event, relatedProductId) => {
        event.preventDefault()
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        try {
            const response = await api.post('/wishlist/toggle', {
                productId: relatedProductId
            })
            const refreshed = await api.get('/wishlist')
            setWishlistItems(refreshed.data.items || [])
            window.dispatchEvent(new Event('updateNavbarCounts'))
            setActionMessage(response.data.message || '')
        } catch (error) {
            setActionMessage(
                error.response?.data?.message || 'Wishlist update failed'
            )
        }
    }

    if (loading) {
        return (
            <div className="pdp-page">
                <Navbar />
                <div className="pdp-loading">Loading fragrance details...</div>
                <Footer />
            </div>
        )
    }

    if (!product) return null

    // ---------------- 6. PRICE & STOCK CALCULATION ----------------
    const currentPrice = selectedVariant
        ? selectedVariant.price
        : (product.discountPrice ?? product.price)

    const originalPrice = selectedVariant
        ? selectedVariant.originalPrice
        : product.price

    const hasDiscount = originalPrice && currentPrice < originalPrice
    const discountPercent = hasDiscount
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0

    const currentStock = selectedVariant ? selectedVariant.stock : product.stock
    const maxQuantity = Math.min(currentStock, 10)
    const isOutOfStock = currentStock <= 0

    return (
        <div className="pdp-page">
            <Navbar />

            <div className="pdp-breadcrumb">
                <Link to="/">Home</Link>
                <span>/</span>
                <Link to="/shop">Shop</Link>
                <span>/</span>
                <span>{product.name}</span>
            </div>

            <main className="pdp-container">
                <section className="pdp-top-grid">
                    {/* Left: Zoomable Image Gallery */}
                    <div className="pdp-gallery">
                        <div
                            className={`pdp-main-image-wrap ${isZoomed ? 'zoomed' : ''}`}
                            onMouseEnter={() => setIsZoomed(true)}
                            onMouseLeave={() => setIsZoomed(false)}
                            onMouseMove={handleImageMouseMove}
                        >
                            <button
                                type="button"
                                className="pdp-wishlist-btn"
                                onClick={handleToggleWishlist}
                                aria-label="Add to Wishlist"
                            >
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill={inWishlist ? 'currentColor' : 'none'}
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                </svg>
                            </button>
                            <img
                                src={activeImage}
                                alt={product.name}
                                style={{
                                    transformOrigin: `${zoomPosition.horizontal}% ${zoomPosition.vertical}%`
                                }}
                            />
                        </div>

                        <div className="pdp-thumbnails">
                            {(product.images || []).map(
                                (imageUrl, imageIndex) => (
                                    <button
                                        type="button"
                                        key={imageIndex}
                                        className={`pdp-thumb-btn ${activeImage === imageUrl ? 'active' : ''}`}
                                        onClick={() => setActiveImage(imageUrl)}
                                    >
                                        <img
                                            src={imageUrl}
                                            alt={`${product.name} view ${imageIndex + 1}`}
                                        />
                                    </button>
                                )
                            )}
                        </div>
                    </div>

                    {/* Middle: Product Info & Variant Selector */}
                    <div className="pdp-info">
                        <span className="pdp-label">YUMERA</span>
                        <h1 className="pdp-title">{product.name}</h1>
                        <p className="pdp-subtitle">
                            {product.fragranceFamily ||
                                product.subcategoryId?.name}
                            {product.longevity ? ` • ${product.longevity}` : ''}
                        </p>

                        <div className="pdp-rating-row">
                            <span className="pdp-stars">
                                {'★'.repeat(
                                    Math.round(reviewData.averageRating || 0)
                                )}
                                {'☆'.repeat(
                                    5 -
                                    Math.round(
                                        reviewData.averageRating || 0
                                    )
                                )}
                            </span>
                            <span className="pdp-rating-text">
                                {reviewData.totalReviews > 0
                                    ? `${reviewData.averageRating} (${reviewData.totalReviews} Reviews)`
                                    : 'No reviews yet'}
                            </span>
                        </div>

                        <div className="pdp-price-row">
                            <span className="pdp-current-price">
                                ₹{currentPrice}
                            </span>
                            {hasDiscount && (
                                <>
                                    <span className="pdp-original-price">
                                        ₹{originalPrice}
                                    </span>
                                    <span className="pdp-discount-badge">
                                        {discountPercent}% OFF
                                    </span>
                                </>
                            )}
                        </div>

                        <p
                            className={`pdp-stock-status ${isOutOfStock ? 'out' : 'in'}`}
                        >
                            {isOutOfStock
                                ? 'Out of Stock'
                                : currentStock <= 5
                                    ? `In Stock • Only ${currentStock} left`
                                    : 'In Stock'}
                        </p>

                        {product.variants?.length > 0 && (
                            <div className="pdp-variant-section">
                                <span className="pdp-section-label">SIZE</span>
                                <div className="pdp-variant-list">
                                    {product.variants.map((variant) => (
                                        <button
                                            type="button"
                                            key={variant._id}
                                            className={`pdp-variant-btn ${selectedVariant?._id === variant._id ? 'active' : ''}`}
                                            onClick={() =>
                                                handleVariantSelect(variant)
                                            }
                                        >
                                            {variant.size}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="pdp-qty-section">
                            <span className="pdp-section-label">QUANTITY</span>
                            <div className="pdp-qty-box">
                                <button
                                    type="button"
                                    disabled={isOutOfStock || quantity <= 1}
                                    onClick={() =>
                                        setQuantity((previousQuantity) =>
                                            Math.max(1, previousQuantity - 1)
                                        )
                                    }
                                >
                                    −
                                </button>
                                <span>{isOutOfStock ? 0 : quantity}</span>
                                <button
                                    type="button"
                                    disabled={
                                        isOutOfStock || quantity >= maxQuantity
                                    }
                                    onClick={() =>
                                        setQuantity((previousQuantity) =>
                                            Math.min(
                                                maxQuantity,
                                                previousQuantity + 1
                                            )
                                        )
                                    }
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        {actionMessage && (
                            <p className="pdp-feedback-msg">{actionMessage}</p>
                        )}

                        <div className="pdp-actions">
                            <button
                                type="button"
                                className="pdp-add-cart-btn"
                                disabled={isOutOfStock}
                                onClick={() => handleAddToCart(false)}
                            >
                                {isOutOfStock ? 'OUT OF STOCK' : 'ADD TO CART'}
                            </button>
                            <button
                                type="button"
                                className="pdp-buy-now-btn"
                                disabled={isOutOfStock}
                                onClick={() => handleAddToCart(true)}
                            >
                                BUY NOW
                            </button>
                        </div>
                    </div>

                    {/* Right: Customer Reviews Card */}
                    <aside className="pdp-reviews-card">
                        <h3>Customer Reviews</h3>
                        <div className="pdp-reviews-score">
                            <span className="score-num">
                                {reviewData.totalReviews > 0
                                    ? reviewData.averageRating
                                    : '0.0'}
                            </span>
                            <div>
                                <div className="pdp-stars">
                                    {'★'.repeat(
                                        Math.round(
                                            reviewData.averageRating || 0
                                        )
                                    )}
                                    {'☆'.repeat(
                                        5 -
                                        Math.round(
                                            reviewData.averageRating || 0
                                        )
                                    )}
                                </div>
                                <span className="score-sub">
                                    {reviewData.totalReviews} Verified{' '}
                                    {reviewData.totalReviews === 1
                                        ? 'Rating'
                                        : 'Ratings'}
                                </span>
                            </div>
                        </div>

                        <div className="pdp-rating-bars">
                            {reviewData.ratingBreakdown.map((ratingRow) => (
                                <div
                                    className="pdp-bar-row"
                                    key={ratingRow.star}
                                >
                                    <span>{ratingRow.star} ★</span>
                                    <div className="pdp-bar-track">
                                        <div
                                            className="pdp-bar-fill"
                                            style={{
                                                width: `${ratingRow.percent}%`
                                            }}
                                        ></div>
                                    </div>
                                    <span className="pdp-bar-pct">
                                        {ratingRow.percent}%
                                    </span>
                                </div>
                            ))}
                        </div>

                        {reviewData.reviews.length === 0 ? (
                            <p className="pdp-reviews-note">
                                Reviews from verified buyers will appear here
                                once orders are reviewed.
                            </p>
                        ) : (
                            <div className="pdp-reviews-list">
                                {reviewData.reviews.map((rev) => (
                                    <div
                                        key={rev._id}
                                        className="pdp-review-item"
                                    >
                                        <div className="pdp-review-top">
                                            <strong>
                                                {rev.userId?.name ||
                                                    'Verified Buyer'}
                                            </strong>
                                            <span className="pdp-stars">
                                                {'★'.repeat(rev.rating)}
                                                {'☆'.repeat(5 - rev.rating)}
                                            </span>
                                        </div>
                                        <p className="pdp-review-comment">
                                            &ldquo;{rev.comment}&rdquo;
                                        </p>
                                        <span className="pdp-review-date">
                                            {new Date(
                                                rev.createdAt
                                            ).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </aside>
                </section>

                {/* Fragrance Notes & Description Grid */}
                <section className="pdp-details-grid">
                    <div className="pdp-detail-card">
                        <h4>FRAGRANCE NOTES</h4>
                        <p>
                            <strong>Top Notes:</strong>{' '}
                            {product.topNotes || 'Signature Citrus & Spice'}
                        </p>
                        <p>
                            <strong>Heart Notes:</strong>{' '}
                            {product.heartNotes || 'Floral & Aromatic Accord'}
                        </p>
                        <p>
                            <strong>Base Notes:</strong>{' '}
                            {product.baseNotes || 'Warm Woods & Musk'}
                        </p>
                    </div>

                    <div className="pdp-detail-card">
                        <h4>DESCRIPTION</h4>
                        <p>{product.description}</p>
                    </div>

                    <div className="pdp-detail-card">
                        <h4>INGREDIENTS</h4>
                        <p>
                            Detailed botanical extracts and pure perfume
                            formulation: Alcohol Denat., Parfum (Fragrance),
                            Aqua (Water), Limonene, Linalool, Citronellol,
                            Geraniol, Coumarin, Benzyl Salicylate.
                        </p>
                    </div>

                    <div className="pdp-detail-card">
                        <h4>HOW TO USE</h4>
                        <p>
                            Spray lightly on pulse points such as the wrists,
                            neck, and behind the ears. Avoid rubbing the
                            fragrance after application.
                        </p>
                    </div>

                    <div className="pdp-detail-card">
                        <h4>SHIPPING & RETURNS</h4>
                        <p>
                            • Safe packaging and fast 3–5 day delivery
                            nationwide.
                        </p>
                        <p>
                            • 14-day hassle-free return policy on sealed,
                            unopened packaging.
                        </p>
                    </div>

                    <div className="pdp-detail-card">
                        <h4>DELIVERY & HIGHLIGHTS</h4>
                        <p>✓ Free Shipping on eligible orders above ₹1,999</p>
                        <p>✓ Estimated Delivery: 3–5 business days</p>
                        <p>✓ 100% Authentic YUMERA Fragrance</p>
                    </div>
                </section>

                {/* Related Products */}
                {relatedProducts.length > 0 && (
                    <section className="pdp-related-section">
                        <h2>You May Also Like</h2>
                        <p className="pdp-related-sub">
                            Discover fragrances you&apos;ll love.
                        </p>
                        <div className="pdp-related-grid">
                            {relatedProducts.map((relatedItem) => {
                                const hasItemDiscount =
                                    relatedItem.discountPrice !== null &&
                                    relatedItem.discountPrice <
                                    relatedItem.price
                                const itemPrice = hasItemDiscount
                                    ? relatedItem.discountPrice
                                    : relatedItem.price

                                const isRelatedWishlisted = wishlistItems.some(
                                    (item) => item.productId === relatedItem._id
                                )

                                return (
                                    <div
                                        key={relatedItem._id}
                                        className="pdp-related-card"
                                    >
                                        <Link
                                            to={`/product/${relatedItem._id}`}
                                            className="pdp-related-link"
                                        >
                                            <div className="pdp-related-img">
                                                <button
                                                    type="button"
                                                    className="pdp-related-wish"
                                                    onClick={(event) =>
                                                        handleToggleRelatedWishlist(
                                                            event,
                                                            relatedItem._id
                                                        )
                                                    }
                                                    aria-label="Add to Wishlist"
                                                >
                                                    <svg
                                                        width="16"
                                                        height="16"
                                                        viewBox="0 0 24 24"
                                                        fill={
                                                            isRelatedWishlisted
                                                                ? 'currentColor'
                                                                : 'none'
                                                        }
                                                        stroke="currentColor"
                                                        strokeWidth="1.8"
                                                    >
                                                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                                    </svg>
                                                </button>
                                                <img
                                                    src={relatedItem.imageUrl}
                                                    alt={relatedItem.name}
                                                />
                                            </div>
                                            <div className="pdp-related-body">
                                                <span className="pdp-related-cat">
                                                    {relatedItem.fragranceFamily ||
                                                        relatedItem
                                                            .subcategoryId
                                                            ?.name}
                                                </span>
                                                <h3>{relatedItem.name}</h3>
                                                <div className="pdp-related-stars">
                                                    ★★★★★ <span>4.8</span>
                                                </div>
                                                <div className="pdp-related-price">
                                                    <span>₹{itemPrice}</span>
                                                    {hasItemDiscount && (
                                                        <del>
                                                            ₹{relatedItem.price}
                                                        </del>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                        <div className="pdp-related-footer">
                                            <Link
                                                to={`/product/${relatedItem._id}`}
                                                className="pdp-related-cart-btn"
                                            >
                                                VIEW & ADD TO CART
                                            </Link>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    )
}

export default ProductDetailsPage
