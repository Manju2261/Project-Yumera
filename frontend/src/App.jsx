import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    useLocation
} from 'react-router-dom'
import HomePage from './features/home/pages/HomePage'
import AboutUsPage from './features/home/pages/AboutUsPage'
import ShippingReturnsPage from './features/home/pages/ShippingReturnsPage'
import PrivacyPolicyPage from './features/home/pages/PrivacyPolicyPage'
import TermsOfServicePage from './features/home/pages/TermsOfServicePage'
import ContactUsPage from './features/home/pages/ContactUsPage'
import ShopPage from './features/shop/pages/ShopPage'
import ProductDetailsPage from './features/shop/pages/ProductDetailsPage'
import WishlistPage from './features/cart/pages/WishlistPage'
import CartPage from './features/cart/pages/CartPage'
import CheckoutPage from './features/order/pages/CheckoutPage'
import OrderSuccessPage from './features/order/pages/OrderSuccessPage'
import OrderFailedPage from './features/order/pages/OrderFailedPage'
import OrderPage from './features/order/pages/OrderPage'
import OrderDetailsPage from './features/order/pages/OrderDetailsPage'
import WriteReviewPage from './features/order/pages/WriteReviewPage'
import MyReviewsPage from './features/review/pages/MyReviewPage'
import WalletPage from './features/wallet/pages/WalletPage'
import SignupPage from './features/authentication/pages/SignupPage'
import LoginPage from './features/authentication/pages/LoginPage'
import VerifyOTPPage from './features/authentication/pages/VerifyOTPPage'
import ForgotPasswordPage from './features/authentication/pages/ForgotPasswordPage'
import ResetPasswordPage from './features/authentication/pages/ResetPasswordPage'
import ProfilePage from './features/userProfile/pages/ProfilePage'
import EditProfilePage from './features/userProfile/pages/EditProfilePage'
import ChangePasswordPage from './features/userProfile/pages/ChangePasswordPage'
import AddressListPage from './features/addressManagement/pages/AddressListPage'
import AddAddressPage from './features/addressManagement/pages/AddAddressPage'
import EditAddressPage from './features/addressManagement/pages/EditAddressPage'
import ChangeEmailPage from './features/userProfile/pages/ChangeEmailPage'
import AdminLoginPage from './features/adminAuthentication/pages/AdminLoginPage'
import AdminUsersPage from './features/adminUserManagement/pages/AdminUsersPage'
import AdminCategoriesPage from './features/adminCategoryManagement/pages/AdminCategoriesPage'
import AdminProductsPage from './features/adminProductManagement/pages/AdminProductsPage'
import AdminAddProductPage from './features/adminProductManagement/pages/AdminAddProductPage'
import AdminOrdersPage from './features/adminOrderManagement/pages/AdminOrdersPage'
import AdminOrderDetailsPage from './features/adminOrderManagement/pages/AdminOrderDetailsPage'
import AdminCouponsPage from './features/adminCouponManagement/pages/AdminCouponsPage'
import AdminOffersPage from './features/adminOfferManagement/pages/AdminOfferPage'
import AdminSalesReportPage from './features/adminReportManagement/pages/AdminSalesReportPage'
import AdminDashboardPage from './features/adminReportManagement/pages/AdminDashboardPage'
import ErrorPage from './components/common/ErrorPage'
import ErrorBoundary from './components/common/ErrorBoundary'
import PageLoader from './components/common/PageLoader'
import { GoogleOAuthProvider } from '@react-oauth/google'

import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api from './services/api'
import {
    setCredentials,
    logout,
    setAdminCredentials,
    adminLogout
} from './features/authentication/authSlice'

//--------------------------------------------------------------
// Scrolls to the top of the page whenever the route changes.
function ScrollToTop() {
    const { pathname, search, key } = useLocation()

    useEffect(() => {
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual'
        }

        const scrollNow = () => {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
            document.documentElement.scrollTop = 0
            document.body.scrollTop = 0
        }

        scrollNow()
        const frameId = requestAnimationFrame(scrollNow)

        return () => cancelAnimationFrame(frameId)
    }, [pathname, search, key])

    return null
}

//--------------------------------------------------------------
// Protected User Route.

function ProtectedUserRoute({ children, sessionLoading, isAuthenticated }) {
    if (sessionLoading) {
        return <PageLoader />
    }

    return isAuthenticated ? children : <Navigate to="/login" replace />
}

// Redirects authenticated users away from guest-only pages.
function GuestRoute({
    children,
    sessionLoading,
    isAuthenticated,
    redirectTo = '/'
}) {
    if (sessionLoading) {
        return <PageLoader />
    }

    return isAuthenticated ? <Navigate to={redirectTo} replace /> : children
}

// Protected Admin Route.
function ProtectedAdminRoute({
    children,
    sessionLoading,
    isAdminAuthenticated
}) {
    if (sessionLoading) {
        return <PageLoader />
    }

    return isAdminAuthenticated ? (
        children
    ) : (
        <Navigate to="/admin/login" replace />
    )
}

//------------------------------------------------------------------------------------

function App() {
    const [sessionLoading, setSessionLoading] = useState(true)
    const dispatch = useDispatch()

    // Reads user and admin authentication status from Redux.
    const { isAuthenticated, isAdminAuthenticated } = useSelector(
        (state) => state.auth
    )
    // Restores user and admin sessions when the application loads.
    useEffect(() => {
        const restoreSessions = async () => {
            // Restores the user session.
            try {
                const userResponse = await api.get('/auth/profile')
                dispatch(setCredentials(userResponse.data.user))
            } catch {
                dispatch(logout())
            }

            // Restores the admin session.
            try {
                const adminResponse = await api.get('/admin/me')
                dispatch(setAdminCredentials(adminResponse.data.admin))
            } catch {
                dispatch(adminLogout())
            }
            setSessionLoading(false)
        }

        restoreSessions()
    }, [dispatch])

    return (
        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
            <BrowserRouter>
                <ScrollToTop />
                <ErrorBoundary>
                    {/* Defines public, guest-only, and protected application routes. */}
                    <Routes>
                        {/* Public route */}
                        <Route path="/" element={<HomePage />} />
                        <Route path="/about" element={<AboutUsPage />} />
                        <Route
                            path="/shipping-returns"
                            element={<ShippingReturnsPage />}
                        />
                        <Route
                            path="/privacy-policy"
                            element={<PrivacyPolicyPage />}
                        />
                        <Route
                            path="/terms-of-service"
                            element={<TermsOfServicePage />}
                        />
                        <Route path="/contact-us" element={<ContactUsPage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route
                            path="/men"
                            element={<ShopPage defaultCategoryName="Men" />}
                        />
                        <Route
                            path="/women"
                            element={<ShopPage defaultCategoryName="Women" />}
                        />
                        <Route
                            path="/product/:id"
                            element={<ProductDetailsPage />}
                        />

                        {/* Guest-only routes */}
                        <Route
                            path="/signup"
                            element={
                                <GuestRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <SignupPage />
                                </GuestRoute>
                            }
                        />
                        <Route
                            path="/login"
                            element={
                                <GuestRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <LoginPage />
                                </GuestRoute>
                            }
                        />

                        {/* Public authentication flow routes */}
                        <Route path="/verify-otp" element={<VerifyOTPPage />} />
                        <Route
                            path="/forgot-password"
                            element={<ForgotPasswordPage />}
                        />
                        <Route
                            path="/reset-password"
                            element={<ResetPasswordPage />}
                        />

                        {/* Protected user routes */}
                        {/* Protected user routes */}
                        <Route
                            path="/wishlist"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <WishlistPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/cart"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <CartPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/checkout"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <CheckoutPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/order-success/:orderId"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <OrderSuccessPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/order-failed"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <OrderFailedPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/orders"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <OrderPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/orders/:orderId"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <OrderDetailsPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/orders/:orderId/review"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <WriteReviewPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/reviews"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <MyReviewsPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/wallet"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <WalletPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/profile"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <ProfilePage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/profile/edit"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <EditProfilePage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/profile/change-password"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <ChangePasswordPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/profile/change-email"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <ChangeEmailPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/addresses"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <AddressListPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/address/add"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <AddAddressPage />
                                </ProtectedUserRoute>
                            }
                        />
                        <Route
                            path="/address/edit/:id"
                            element={
                                <ProtectedUserRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAuthenticated}
                                >
                                    <EditAddressPage />
                                </ProtectedUserRoute>
                            }
                        />

                        {/* Admin routes */}
                        <Route
                            path="/admin"
                            element={<Navigate to="/admin/dashboard" replace />}
                        />
                        <Route
                            path="/admin/login"
                            element={
                                <GuestRoute
                                    sessionLoading={sessionLoading}
                                    isAuthenticated={isAdminAuthenticated}
                                    redirectTo="/admin/dashboard"
                                >
                                    <AdminLoginPage />
                                </GuestRoute>
                            }
                        />
                        <Route
                            path="/admin/users"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminUsersPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/categories"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminCategoriesPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/products"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminProductsPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/products/add"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminAddProductPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/products/edit/:productId"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminAddProductPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/orders"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminOrdersPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/orders/:orderId"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminOrderDetailsPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/coupons"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminCouponsPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/offers"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminOffersPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/dashboard"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminDashboardPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route
                            path="/admin/sales-report"
                            element={
                                <ProtectedAdminRoute
                                    sessionLoading={sessionLoading}
                                    isAdminAuthenticated={isAdminAuthenticated}
                                >
                                    <AdminSalesReportPage />
                                </ProtectedAdminRoute>
                            }
                        />
                        <Route path="/500" element={<ErrorPage code="500" />} />
                        <Route path="*" element={<ErrorPage code="404" />} />
                    </Routes>
                </ErrorBoundary>
            </BrowserRouter>
        </GoogleOAuthProvider>
    )
}

export default App
