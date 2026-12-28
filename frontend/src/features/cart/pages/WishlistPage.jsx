import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './CartWishlist.css'

function WishlistPage() {
    const navigate = useNavigate()
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')

    useEffect(() => {
        const loadWishlist = async () => {
            try {
                const res = await api.get('/wishlist')
                setItems(res.data.items || [])
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message || 'Failed to load wishlist'
                )
            } finally {
                setLoading(false)
            }
        }
        loadWishlist()
    }, [])

    const handleMoveToCart = async (item) => {
        setErrorMsg('')
        try {
            await api.post('/cart/add', {
                productId: item.productId,
                variantId: item.variantId,
                quantity: 1
            })
            setItems((prev) => prev.filter((i) => i._id !== item._id))
            window.dispatchEvent(new Event('updateNavbarCounts'))
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Unable to move item to cart'
            )
        }
    }

    const handleRemove = async (wishlistId) => {
        setErrorMsg('')
        try {
            await api.delete(`/wishlist/${wishlistId}`)
            setItems((prev) => prev.filter((i) => i._id !== wishlistId))
            window.dispatchEvent(new Event('updateNavbarCounts'))
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to remove item'
            )
        }
    }

    return (
        <div className="cw-page">
            <Navbar />

            <main className="cw-container">
                <div className="cw-top-bar">
                    <button
                        type="button"
                        className="cw-back-btn"
                        onClick={() => navigate(-1)}
                    >
                        ← Back
                    </button>
                    <Link to="/shop" className="cw-back-link">
                        Continue Shopping →
                    </Link>
                </div>

                <div className="cw-header">
                    <h1>My Wishlist</h1>
                    <p>
                        {items.filter((item) => item.isAvailable).length} Saved
                        Fragrances
                    </p>
                </div>

                {errorMsg && <div className="cw-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="cw-empty">Loading your wishlist...</div>
                ) : items.length === 0 ? (
                    <div className="cw-empty">
                        <p>Your wishlist is currently empty.</p>
                        <Link to="/shop" className="cw-primary-btn">
                            EXPLORE FRAGRANCES
                        </Link>
                    </div>
                ) : (
                    <div className="cw-wishlist-grid">
                        {items.map((item) => {
                            const outOfStock =
                                !item.isAvailable || item.stock <= 0
                            return (
                                <div key={item._id} className="cw-wish-card">
                                    <Link
                                        to={
                                            item.isAvailable
                                                ? `/product/${item.productId}`
                                                : '/shop'
                                        }
                                        className="cw-wish-img"
                                    >
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                        />
                                        {outOfStock && (
                                            <span className="cw-badge">
                                                {!item.isAvailable
                                                    ? 'Unavailable'
                                                    : 'Out of Stock'}
                                            </span>
                                        )}
                                    </Link>
                                    <div className="cw-wish-body">
                                        <h3>{item.name}</h3>
                                        {item.size && (
                                            <span className="cw-size">
                                                {item.size}
                                            </span>
                                        )}
                                        <div className="cw-price-row">
                                            <span>₹{item.price}</span>
                                            {item.originalPrice >
                                                item.price && (
                                                <del>₹{item.originalPrice}</del>
                                            )}
                                        </div>
                                        <div className="cw-wish-actions">
                                            <button
                                                type="button"
                                                className="cw-primary-btn"
                                                disabled={outOfStock}
                                                onClick={() =>
                                                    handleMoveToCart(item)
                                                }
                                            >
                                                {outOfStock
                                                    ? 'UNAVAILABLE'
                                                    : 'MOVE TO CART'}
                                            </button>
                                            <button
                                                type="button"
                                                className="cw-outline-btn"
                                                onClick={() =>
                                                    handleRemove(item._id)
                                                }
                                            >
                                                REMOVE
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    )
}

export default WishlistPage
