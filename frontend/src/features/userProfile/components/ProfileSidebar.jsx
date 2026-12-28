import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../../authentication/authSlice'
import api from '../../../services/api'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import './ProfileLayout.css'

function ProfileSidebar() {
    const [showLogoutModal, setShowLogoutModal] = useState(false)
    const location = useLocation()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const user = useSelector((state) => state.auth.user)

    const handleLogout = async () => {
        try {
            await api.post('/auth/logout')
        } catch (error) {
            console.error('User logout failed:', error)
        } finally {
            dispatch(logout())
            navigate('/login')
        }
    }

    const isGoogleUser = user?.authProvider === 'google'

    return (
        <div className="profile-sidebar-card">
            {/* User Profile Mini Header */}
            <div className="sidebar-user-info">
                <div className="sidebar-avatar">
                    {user?.profileImageUrl ? (
                        <img src={user.profileImageUrl} alt="Profile" />
                    ) : (
                        <span>
                            {user?.name
                                ? user.name.charAt(0).toUpperCase()
                                : 'U'}
                        </span>
                    )}
                </div>
                <h3 className="sidebar-user-name">
                    {user?.name || 'Customer'}
                </h3>
                <p className="sidebar-user-email">{user?.email}</p>
            </div>

            {/* Navigation Links */}
            <nav className="sidebar-nav-menu">
                <Link
                    to="/profile"
                    className={`sidebar-nav-item ${location.pathname === '/profile' || location.pathname === '/profile/edit' ? 'active' : ''}`}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                            />
                        </svg>
                    </span>
                    <span>My Profile</span>
                </Link>

                <Link
                    to="/addresses"
                    className={`sidebar-nav-item ${location.pathname.startsWith('/address') ? 'active' : ''}`}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                            />
                        </svg>
                    </span>
                    <span>My Addresses</span>
                </Link>

                <Link
                    to="/orders"
                    className={`sidebar-nav-item ${location.pathname.startsWith('/orders') ? 'active' : ''}`}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
                            />
                        </svg>
                    </span>
                    <span>My Orders</span>
                </Link>

                <Link
                    to="/reviews"
                    className={`sidebar-nav-item ${location.pathname.startsWith('/reviews') ? 'active' : ''}`}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                            />
                        </svg>
                    </span>
                    <span>My Reviews</span>
                </Link>

                <Link
                    to="/wallet"
                    className={`sidebar-nav-item ${location.pathname.startsWith('/wallet') ? 'active' : ''}`}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
                            />
                        </svg>
                    </span>
                    <span>My Wallet</span>
                </Link>

                {!isGoogleUser && (
                    <>
                        <Link
                            to="/profile/change-password"
                            className={`sidebar-nav-item ${location.pathname === '/profile/change-password' ? 'active' : ''}`}
                        >
                            <span className="sidebar-nav-icon">
                                <svg
                                    width="18"
                                    height="18"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                                    />
                                </svg>
                            </span>
                            <span>Change Password</span>
                        </Link>

                        <Link
                            to="/profile/change-email"
                            className={`sidebar-nav-item ${location.pathname === '/profile/change-email' ? 'active' : ''}`}
                        >
                            <span className="sidebar-nav-icon">
                                <svg
                                    width="18"
                                    height="18"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                                    />
                                </svg>
                            </span>
                            <span>Change Email</span>
                        </Link>
                    </>
                )}
            </nav>

            {/* Logout Button */}
            <div className="sidebar-footer">
                <button
                    type="button"
                    className="sidebar-logout-btn"
                    onClick={() => setShowLogoutModal(true)}
                >
                    <span className="sidebar-nav-icon">
                        <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
                            />
                        </svg>
                    </span>
                    <span>Logout</span>
                </button>
            </div>

            {showLogoutModal && (
                <ConfirmationModal
                    message="Do you want to logout from your account?"
                    onConfirm={handleLogout}
                    onCancel={() => setShowLogoutModal(false)}
                />
            )}
        </div>
    )
}

export default ProfileSidebar
