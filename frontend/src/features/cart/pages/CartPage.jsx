import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './CartWishlist.css'

const CART_ITEMS_PER_PAGE = 5

function CartPage() {
    const navigate = useNavigate()
    const [cart, setCart] = useState({
        items: [],
        subtotal: 0,
        totalItems: 0,
        canCheckout: false
    })
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')
    const [selectedIds, setSelectedIds] = useState([])
    const [currentPage, setCurrentPage] = useState(1)

    useEffect(() => {
        const loadCart = async () => {
            try {
                const res = await api.get('/cart')
                const items = res.data.items || []
                setCart({
                    items,
                    subtotal: res.data.subtotal || 0,
                    totalItems: res.data.totalItems || 0,
                    canCheckout: Boolean(res.data.canCheckout)
                })
                const savedSelection = sessionStorage.getItem('cartSelectedIds')
                const savedKnown = sessionStorage.getItem('cartKnownIds')
                const allIds = items.map((item) => item._id)

                if (savedSelection !== null && savedKnown !== null) {
                    const parsedSelected = JSON.parse(savedSelection)
                    const parsedKnown = JSON.parse(savedKnown)
                    const nextSelected = allIds.filter(
                        (id) =>
                            parsedSelected.includes(id) ||
                            !parsedKnown.includes(id)
                    )
                    setSelectedIds(nextSelected)
                    sessionStorage.setItem(
                        'cartSelectedIds',
                        JSON.stringify(nextSelected)
                    )
                } else {
                    setSelectedIds(allIds)
                    sessionStorage.setItem(
                        'cartSelectedIds',
                        JSON.stringify(allIds)
                    )
                }
                sessionStorage.setItem('cartKnownIds', JSON.stringify(allIds))
            } catch (error) {
                setErrorMsg(
                    error.response?.data?.message || 'Failed to load cart'
                )
            } finally {
                setLoading(false)
            }
        }
        loadCart()
    }, [])

    const handleUpdateQty = async (cartItemId, newQty) => {
        setErrorMsg('')
        try {
            const res = await api.patch(`/cart/${cartItemId}`, {
                quantity: newQty
            })
            setCart({
                items: res.data.items || [],
                subtotal: res.data.subtotal || 0,
                totalItems: res.data.totalItems || 0,
                canCheckout: Boolean(res.data.canCheckout)
            })
            window.dispatchEvent(new Event('updateNavbarCounts'))
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to update quantity'
            )
        }
    }

    const handleRemove = async (cartItemId) => {
        setErrorMsg('')
        try {
            const res = await api.delete(`/cart/${cartItemId}`)
            setCart({
                items: res.data.items || [],
                subtotal: res.data.subtotal || 0,
                totalItems: res.data.totalItems || 0,
                canCheckout: Boolean(res.data.canCheckout)
            })
            setSelectedIds((prev) => {
                const updated = prev.filter((id) => id !== cartItemId)
                sessionStorage.setItem(
                    'cartSelectedIds',
                    JSON.stringify(updated)
                )
                return updated
            })
            window.dispatchEvent(new Event('updateNavbarCounts'))
        } catch (error) {
            setErrorMsg(
                error.response?.data?.message || 'Failed to remove item'
            )
        }
    }

    const handleToggleSelect = (itemId) => {
        setSelectedIds((prev) => {
            const updated = prev.includes(itemId)
                ? prev.filter((id) => id !== itemId)
                : [...prev, itemId]
            sessionStorage.setItem('cartSelectedIds', JSON.stringify(updated))
            return updated
        })
    }

    const selectedItems = cart.items.filter((item) =>
        selectedIds.includes(item._id)
    )
    const selectedSubtotal = selectedItems.reduce(
        (sum, item) => sum + item.itemTotal,
        0
    )
    const shippingFee =
        selectedSubtotal === 0 || selectedSubtotal >= 1999 ? 0 : 99
    const canCheckoutSelected =
        selectedItems.length > 0 &&
        selectedItems.every(
            (item) =>
                item.isAvailable && !item.isOutOfStock && !item.exceedsStock
        )

    const totalPages = Math.max(
        1,
        Math.ceil(cart.items.length / CART_ITEMS_PER_PAGE)
    )
    const safePage = Math.min(currentPage, totalPages)
    const startIndex = (safePage - 1) * CART_ITEMS_PER_PAGE
    const paginatedItems = cart.items.slice(
        startIndex,
        startIndex + CART_ITEMS_PER_PAGE
    )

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
                    <h1>Shopping Bag</h1>
                    <p>{cart.totalItems} Items in your bag</p>
                </div>
                {errorMsg && <div className="cw-alert">{errorMsg}</div>}

                {loading ? (
                    <div className="cw-empty">Loading your bag...</div>
                ) : cart.items.length === 0 ? (
                    <div className="cw-empty">
                        <p>Your shopping bag is empty.</p>
                        <Link to="/shop" className="cw-primary-btn">
                            EXPLORE FRAGRANCES
                        </Link>
                    </div>
                ) : (
                    <div className="cw-cart-layout">
                        <div className="cw-cart-list">
                            {paginatedItems.map((item) => {
                                const disabled =
                                    !item.isAvailable || item.isOutOfStock
                                const maxQty = Math.min(item.stock, 10)

                                return (
                                    <div
                                        key={item._id}
                                        className={`cw-cart-item ${disabled ? 'disabled' : ''}`}
                                    >
                                        <input
                                            type="checkbox"
                                            className="cw-checkbox"
                                            checked={selectedIds.includes(
                                                item._id
                                            )}
                                            onChange={() =>
                                                handleToggleSelect(item._id)
                                            }
                                        />
                                        <Link
                                            to={
                                                item.isAvailable
                                                    ? `/product/${item.productId}`
                                                    : '/shop'
                                            }
                                            className="cw-cart-img"
                                        >
                                            <img
                                                src={item.imageUrl}
                                                alt={item.name}
                                            />
                                        </Link>

                                        <div className="cw-cart-info">
                                            <h3>{item.name}</h3>
                                            <span className="cw-size">
                                                Size: {item.size}
                                            </span>
                                            <div className="cw-price-row">
                                                <span>₹{item.unitPrice}</span>
                                                {item.originalPrice >
                                                    item.unitPrice && (
                                                    <del>
                                                        ₹{item.originalPrice}
                                                    </del>
                                                )}
                                            </div>

                                            {!item.isAvailable && (
                                                <p className="cw-item-warn">
                                                    This product is currently
                                                    unavailable. Please remove
                                                    it to checkout.
                                                </p>
                                            )}
                                            {item.isAvailable &&
                                                item.isOutOfStock && (
                                                    <p className="cw-item-warn">
                                                        Out of stock. Please
                                                        remove it to checkout.
                                                    </p>
                                                )}
                                            {item.isAvailable &&
                                                !item.isOutOfStock &&
                                                item.exceedsStock && (
                                                    <p className="cw-item-warn">
                                                        Only {item.stock} left
                                                        in stock. Please reduce
                                                        quantity.
                                                    </p>
                                                )}
                                        </div>

                                        <div className="cw-cart-controls">
                                            <div className="cw-qty-box">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        disabled ||
                                                        item.quantity <= 1
                                                    }
                                                    onClick={() =>
                                                        handleUpdateQty(
                                                            item._id,
                                                            item.quantity - 1
                                                        )
                                                    }
                                                >
                                                    −
                                                </button>
                                                <span>{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        disabled ||
                                                        item.quantity >= maxQty
                                                    }
                                                    onClick={() =>
                                                        handleUpdateQty(
                                                            item._id,
                                                            item.quantity + 1
                                                        )
                                                    }
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <p>{item.stock}</p>
                                            <div className="cw-item-total">
                                                ₹{item.itemTotal}
                                            </div>
                                            <button
                                                type="button"
                                                className="cw-remove-link"
                                                onClick={() =>
                                                    handleRemove(item._id)
                                                }
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}

                            {totalPages > 1 && (
                                <div className="cw-pagination">
                                    <button
                                        type="button"
                                        className="cw-outline-btn"
                                        disabled={safePage <= 1}
                                        onClick={() =>
                                            setCurrentPage(safePage - 1)
                                        }
                                    >
                                        Previous
                                    </button>
                                    <span className="cw-page-info">
                                        Page {safePage} of {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        className="cw-outline-btn"
                                        disabled={safePage >= totalPages}
                                        onClick={() =>
                                            setCurrentPage(safePage + 1)
                                        }
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>

                        <aside className="cw-summary-card">
                            <h2>Order Summary</h2>
                            <div className="cw-summary-row">
                                <span>
                                    Subtotal ({selectedItems.length} selected)
                                </span>
                                <span>₹{selectedSubtotal}</span>
                            </div>
                            <div className="cw-summary-row">
                                <span>Shipping</span>
                                <span>
                                    {selectedSubtotal === 0
                                        ? '₹0'
                                        : shippingFee === 0
                                          ? 'FREE'
                                          : '₹99'}
                                </span>
                            </div>
                            <div className="cw-summary-total">
                                <span>Total</span>
                                <span>₹{selectedSubtotal + shippingFee}</span>
                            </div>

                            {selectedItems.length === 0 && (
                                <p className="cw-checkout-warn">
                                    Select at least one product to checkout.
                                </p>
                            )}

                            {selectedItems.length > 0 &&
                                !canCheckoutSelected && (
                                    <p className="cw-checkout-warn">
                                        Remove or uncheck
                                        out-of-stock/unavailable items to
                                        proceed.
                                    </p>
                                )}

                            <button
                                type="button"
                                className="cw-primary-btn cw-full"
                                disabled={!canCheckoutSelected}
                                onClick={() =>
                                    navigate('/checkout', {
                                        state: { selectedIds }
                                    })
                                }
                            >
                                PROCEED TO CHECKOUT
                            </button>
                        </aside>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    )
}

export default CartPage
