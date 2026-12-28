import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../services/api'
import { logout } from '../../features/authentication/authSlice'
import { setCartCount, setWishlistCount } from '../../app/shopSlice'
import './Navbar.css'

function Navbar({ transparent = false }) {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { isAuthenticated, user } = useSelector((state) => state.auth)
    const { cartCount, wishlistCount } = useSelector((state) => state.shop)
    const location = useLocation()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
    const profileMenuRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(event.target)
            ) {
                setIsProfileMenuOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleLogout = async () => {
        setIsProfileMenuOpen(false)
        try {
            await api.post('/auth/logout')
        } catch (error) {
            console.error('Logout failed:', error)
        } finally {
            dispatch(logout())
            navigate('/login')
        }
    }

    useEffect(() => {
        const loadCounts = async () => {
            if (!isAuthenticated) {
                dispatch(setCartCount(0))
                dispatch(setWishlistCount(0))
                return
            }
            try {
                const [cartRes, wishlistRes] = await Promise.all([
                    api.get('/cart'),
                    api.get('/wishlist')
                ])
                dispatch(setCartCount(cartRes.data.totalItems || 0))
                dispatch(
                    setWishlistCount(
                        (wishlistRes.data.items || []).filter(
                            (item) => item.isAvailable
                        ).length
                    )
                )
            } catch {
                dispatch(setCartCount(0))
                dispatch(setWishlistCount(0))
            }
        }

        loadCounts()
        window.addEventListener('updateNavbarCounts', loadCounts)
        return () => {
            window.removeEventListener('updateNavbarCounts', loadCounts)
        }
    }, [isAuthenticated, dispatch])

    return (
        <>
            <header
                className={`yumera-navbar ${transparent ? 'yumera-navbar--transparent' : 'yumera-navbar--solid'}`}
            >
                <Link to="/" className="navbar-logo">
                    <span className="logo-name">YUMERA</span>
                    <span className="logo-tagline">The Essence of You.</span>
                </Link>

                <nav className={`navbar-nav ${isMobileMenuOpen ? 'open' : ''}`}>
                    <ul className="navbar-links">
                        <li>
                            <Link
                                to="/"
                                className={
                                    location.pathname === '/' ? 'active' : ''
                                }
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                HOME
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/men"
                                className={
                                    location.pathname === '/men' ? 'active' : ''
                                }
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                MEN
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/women"
                                className={
                                    location.pathname === '/women'
                                        ? 'active'
                                        : ''
                                }
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                WOMEN
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/about"
                                className={
                                    location.pathname === '/about'
                                        ? 'active'
                                        : ''
                                }
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                ABOUT US
                            </Link>
                        </li>
                    </ul>
                </nav>

                <div className="navbar-icons">
                    <Link
                        to="/wishlist"
                        aria-label="Wishlist"
                        className="navbar-icon-btn"
                    >
                        <svg
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                            />
                        </svg>
                        {wishlistCount > 0 && (
                            <span className="navbar-badge">
                                {wishlistCount}
                            </span>
                        )}
                    </Link>

                    <Link
                        to="/cart"
                        aria-label="Cart"
                        className="navbar-icon-btn"
                    >
                        <svg
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"
                            />
                        </svg>
                        {cartCount > 0 && (
                            <span className="navbar-badge">{cartCount}</span>
                        )}
                    </Link>

                    <div className="navbar-profile-wrap" ref={profileMenuRef}>
                        <button
                            type="button"
                            aria-label="Account"
                            className="navbar-profile-link"
                            onClick={() =>
                                setIsProfileMenuOpen((prev) => !prev)
                            }
                            style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer'
                            }}
                        >
                            {isAuthenticated ? (
                                user?.profileImageUrl ? (
                                    <img
                                        src={user.profileImageUrl}
                                        alt="Profile"
                                        className="navbar-profile-image"
                                    />
                                ) : (
                                    <span className="navbar-profile-initial">
                                        {user?.name?.charAt(0)?.toUpperCase()}
                                    </span>
                                )
                            ) : (
                                <svg
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                    />
                                </svg>
                            )}
                        </button>

                        {isProfileMenuOpen && (
                            <div className="navbar-profile-dropdown">
                                {isAuthenticated ? (
                                    <>
                                        <div className="navbar-dropdown-header">
                                            <strong>
                                                {user?.name || 'Customer'}
                                            </strong>
                                            <span>{user?.email}</span>
                                        </div>
                                        <Link
                                            to="/profile"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            My Profile
                                        </Link>
                                        <Link
                                            to="/orders"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            My Orders
                                        </Link>
                                        <Link
                                            to="/wallet"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            My Wallet
                                        </Link>
                                        <Link
                                            to="/addresses"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            My Addresses
                                        </Link>
                                        <button
                                            type="button"
                                            className="navbar-dropdown-logout"
                                            onClick={handleLogout}
                                        >
                                            Logout
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            to="/login"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            Sign In
                                        </Link>
                                        <Link
                                            to="/signup"
                                            onClick={() =>
                                                setIsProfileMenuOpen(false)
                                            }
                                        >
                                            Create Account
                                        </Link>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="navbar-hamburger"
                        aria-label="Toggle menu"
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                    >
                        {isMobileMenuOpen ? (
                            <svg
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        ) : (
                            <svg
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                                />
                            </svg>
                        )}
                    </button>
                </div>
            </header>
            {!transparent && <div className="yumera-navbar-spacer" />}
        </>
    )
}

export default Navbar
