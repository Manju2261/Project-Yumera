import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './HomePage.css'

//----------------------------------------------------------
// Display price, discount, and image for a product card

function getProductInfo(product) {
    const firstVariant =
        product.variants?.find((variant) => variant.isFeatured) ||
        product.variants?.[0]
    const price = firstVariant?.price ?? product.discountPrice ?? product.price
    const originalPrice = firstVariant?.originalPrice ?? product.price
    const hasDiscount = originalPrice > price
    const discountPercent = hasDiscount
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0
    const image = product.images?.[0] || product.imageUrl || ''

    return {
        firstVariant,
        price,
        originalPrice,
        hasDiscount,
        discountPercent,
        image
    }
}

//--------------------------------------------------------------------------------
function HomePage() {
    const navigate = useNavigate()
    const { isAuthenticated } = useSelector((state) => state.auth)

    const [trendingProducts, setTrendingProducts] = useState([])
    const [loadingTrending, setLoadingTrending] = useState(true)
    const [, setCategoryImages] = useState({ men: '', women: '' })
    const [wishlistIds, setWishlistIds] = useState([])
    const [cartMessage, setCartMessage] = useState('')

    const showToast = (message) => {
        setCartMessage(message)
        setTimeout(() => setCartMessage(''), 2500)
    }

    useEffect(() => {
        const fetchHomeData = async () => {
            try {
                // 1. Trending products
                const trendingResponse = await api.get('/products', {
                    params: { limit: 4 }
                })
                setTrendingProducts(trendingResponse.data.products || [])

                // 2. Men & Women category images
                const filtersResponse = await api.get('/products/filters')
                const categories = filtersResponse.data.categories || []
                const menCategory = categories.find(
                    (category) => category.name?.toLowerCase() === 'men'
                )
                const womenCategory = categories.find(
                    (category) => category.name?.toLowerCase() === 'women'
                )

                const menResponse = menCategory
                    ? await api.get('/products', {
                          params: { category: menCategory._id, limit: 1 }
                      })
                    : null
                const womenResponse = womenCategory
                    ? await api.get('/products', {
                          params: { category: womenCategory._id, limit: 1 }
                      })
                    : null

                const menProduct = menResponse?.data?.products?.[0]
                const womenProduct = womenResponse?.data?.products?.[0]

                setCategoryImages({
                    men: menProduct?.images?.[0] || menProduct?.imageUrl || '',
                    women:
                        womenProduct?.images?.[0] ||
                        womenProduct?.imageUrl ||
                        ''
                })

                // 3. Wishlist
                if (isAuthenticated) {
                    const wishlistResponse = await api.get('/wishlist')
                    const ids = (wishlistResponse.data.items || []).map(
                        (item) => item.productId
                    )
                    setWishlistIds(ids)
                } else {
                    setWishlistIds([])
                }
            } catch (error) {
                console.error('Failed to load home data:', error)
            } finally {
                setLoadingTrending(false)
            }
        }
        fetchHomeData()
    }, [isAuthenticated])
    //------------------------------------------------------------------------------

    const handleToggleWishlist = async (productId) => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        try {
            const { data } = await api.post('/wishlist/toggle', { productId })
            if (!data.success) return

            window.dispatchEvent(new Event('updateNavbarCounts'))
            setWishlistIds((previousIds) =>
                data.added
                    ? [...previousIds, productId]
                    : previousIds.filter((id) => id !== productId)
            )
            showToast(
                data.message ||
                    (data.added ? 'Added to wishlist' : 'Removed from wishlist')
            )
        } catch (error) {
            showToast(
                error.response?.data?.message || 'Could not update wishlist'
            )
        }
    }
    //-----------------------------------------------------------------------------

    const handleAddToCart = async (product) => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }

        const defaultVariant =
            product.variants?.find(
                (variant) => variant.isFeatured && variant.stock > 0
            ) ||
            product.variants?.find((variant) => variant.stock > 0) ||
            product.variants?.[0]

        if (!defaultVariant || defaultVariant.stock <= 0) {
            showToast(`${product.name} is currently out of stock`)
            return
        }

        try {
            const { data } = await api.post('/cart/add', {
                productId: product._id,
                variantId: defaultVariant._id,
                quantity: 1
            })
            if (data.success) {
                window.dispatchEvent(new Event('updateNavbarCounts'))
                showToast(`${product.name} added to cart`)
            }
        } catch (error) {
            showToast(error.response?.data?.message || 'Could not add to cart')
        }
    }
    //-----------------------------------------------------------------------------

    return (
        <div className="home-container">
            <Navbar transparent />

            {/* Hero Section */}
            <section className="hero">
                <video
                    className="hero-video"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    poster="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/hero-banner-clean.png"
                >
                    <source
                        src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/YUMERA_Hero+video.mp4"
                        type="video/mp4"
                    />
                </video>
                <div className="hero-overlay"></div>

                <div className="hero-content">
                    <div className="hero-tagline-wrapper">
                        <span className="hero-tagline">
                            DISCOVER YOUR SIGNATURE SCENT
                        </span>
                        <span className="hero-tagline-line"></span>
                    </div>

                    <h1 className="hero-heading">
                        A Fragrance
                        <br />
                        That Feels Like You.
                    </h1>

                    <p className="hero-description">
                        Express your individuality
                        <br />
                        through a scent that stays with you.
                    </p>

                    <div className="hero-cta-group">
                        {!isAuthenticated && (
                            <Link to="/signup" className="hero-primary-btn">
                                SIGN UP
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            <main className="home-main">
                {/* Shop by Category */}
                <section className="home-section home-category-section">
                    <div className="home-section-header">
                        <span className="home-eyebrow">
                            CURATED COLLECTIONS
                        </span>
                        <h2 className="home-section-title">Shop by Category</h2>
                    </div>

                    <div className="category-grid">
                        <Link
                            to="/men"
                            className="category-card category-card-men has-image"
                        >
                            <img
                                src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/For-men.png?v=2"
                                alt="Men Perfume Collection"
                                className="category-card-bg"
                            />
                            <div className="category-card-overlay" />
                            <div className="category-card-content">
                                <span className="category-tag">FOR HIM</span>
                                <h3>MEN</h3>
                                <p>
                                    Woody, spicy, and bold signature scents
                                    crafted for lasting presence.
                                </p>
                                <span className="category-cta">
                                    Explore Collection →
                                </span>
                            </div>
                        </Link>

                        <Link
                            to="/women"
                            className="category-card category-card-women has-image"
                        >
                            <img
                                src="https://yumera-user-uploads-2026.s3.ap-southeast-2.amazonaws.com/assets/For-women.png"
                                alt="Women Perfume Collection"
                                className="category-card-bg"
                            />
                            <div className="category-card-overlay" />
                            <div className="category-card-content">
                                <span className="category-tag">FOR HER</span>
                                <h3>WOMEN</h3>
                                <p>
                                    Floral, radiant, and timeless fragrances
                                    designed for effortless elegance.
                                </p>
                                <span className="category-cta">
                                    Explore Collection →
                                </span>
                            </div>
                        </Link>
                    </div>
                </section>

                {/* Trending Now */}
                <section className="home-section home-trending-section">
                    <div className="home-section-header home-trending-header">
                        <div>
                            <span className="home-eyebrow">MOST LOVED</span>
                            <h2 className="home-section-title">Trending Now</h2>
                        </div>
                        <Link to="/shop" className="home-view-all">
                            VIEW ALL →
                        </Link>
                    </div>

                    {cartMessage && (
                        <div className="home-toast">{cartMessage}</div>
                    )}

                    {loadingTrending ? (
                        <div className="trending-grid">
                            {[1, 2, 3, 4].map((item) => (
                                <div key={item} className="trending-skeleton" />
                            ))}
                        </div>
                    ) : trendingProducts.length === 0 ? (
                        <p className="trending-empty">
                            No fragrances available right now.
                        </p>
                    ) : (
                        <div className="trending-grid">
                            {trendingProducts.map((product) => {
                                const {
                                    firstVariant,
                                    price,
                                    originalPrice,
                                    hasDiscount,
                                    discountPercent,
                                    image
                                } = getProductInfo(product)
                                const isWishlisted = wishlistIds.includes(
                                    product._id
                                )

                                return (
                                    <div
                                        key={product._id}
                                        className="trending-card"
                                    >
                                        <div className="trending-card-media">
                                            <Link
                                                to={`/product/${product._id}`}
                                                className="trending-image-wrap"
                                            >
                                                {hasDiscount && (
                                                    <span className="trending-badge">
                                                        {discountPercent}% OFF
                                                    </span>
                                                )}
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={product.name}
                                                    />
                                                ) : (
                                                    <div className="trending-no-image">
                                                        YUMERA
                                                    </div>
                                                )}
                                            </Link>

                                            <button
                                                type="button"
                                                className={`trending-wishlist-btn ${isWishlisted ? 'active' : ''}`}
                                                onClick={() =>
                                                    handleToggleWishlist(
                                                        product._id
                                                    )
                                                }
                                                aria-label={
                                                    isWishlisted
                                                        ? 'Remove from wishlist'
                                                        : 'Add to wishlist'
                                                }
                                            >
                                                <svg
                                                    width="18"
                                                    height="18"
                                                    viewBox="0 0 24 24"
                                                    fill={
                                                        isWishlisted
                                                            ? '#E12D39'
                                                            : 'none'
                                                    }
                                                    stroke={
                                                        isWishlisted
                                                            ? '#E12D39'
                                                            : '#102A43'
                                                    }
                                                    strokeWidth="1.8"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                                </svg>
                                            </button>
                                        </div>

                                        <div className="trending-info">
                                            <span className="trending-meta">
                                                {product.fragranceFamily ||
                                                    'EAU DE PARFUM'}
                                                {firstVariant?.size
                                                    ? ` | ${firstVariant.size}`
                                                    : ''}
                                            </span>
                                            <Link
                                                to={`/product/${product._id}`}
                                                className="trending-name"
                                            >
                                                {product.name}
                                            </Link>

                                            <div className="trending-price-row">
                                                <span className="trending-price">
                                                    ₹
                                                    {price?.toLocaleString(
                                                        'en-IN'
                                                    )}
                                                </span>
                                                {hasDiscount && (
                                                    <span className="trending-mrp">
                                                        ₹
                                                        {originalPrice?.toLocaleString(
                                                            'en-IN'
                                                        )}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                className="trending-add-btn"
                                                onClick={() =>
                                                    handleAddToCart(product)
                                                }
                                            >
                                                ADD TO CART
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </section>
            </main>

            <Footer />
        </div>
    )
}

export default HomePage
