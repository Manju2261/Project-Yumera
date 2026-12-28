import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { GoogleLogin } from '@react-oauth/google'
import AuthLayout from '../components/AuthLayout'
import { setCredentials } from '../authSlice'
import api from '../../../services/api'
import './SignupPage.css'

//------------------------------------------------------
// Login page

function LoginPage() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const {
        register,
        handleSubmit,
        getValues,
        formState: { errors }
    } = useForm()

    const [serverError, setServerError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    // Sends login credentials to the backend
    const onSubmit = async (data) => {
        try {
            setServerError('')
            setIsLoading(true)

            const response = await api.post('/auth/login', {
                email: data.email,
                password: data.password
            })

            if (response.data.success) {
                // Stores the logged-in user's details in Redux
                dispatch(setCredentials(response.data.user))

                navigate('/', { replace: true })
            }
        } catch (error) {
            setServerError(
                error.response?.data?.message ||
                    'Login failed. Please check your credentials and try again.'
            )
        } finally {
            setIsLoading(false)
        }
    }

    // Sends the Google ID token to the backend for authentication.
    const handleGoogleLogin = async (credentialResponse) => {
        try {
            console.log('Google login success from Google:', credentialResponse)
            setServerError('')
            setIsLoading(true)

            const response = await api.post('/auth/google-login', {
                idToken: credentialResponse.credential
            })

            console.log('Backend response:', response.data)

            if (response.data.success) {
                dispatch(setCredentials(response.data.user))
                navigate('/', { replace: true })
            }
        } catch (error) {
            console.error('Google login backend error:', error)
            setServerError(
                error.response?.data?.message ||
                    'Google login failed. Please try again.'
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AuthLayout>
            <div className="signup-form">
                <h1>YUMERA</h1>
                <p>The Essence of You.</p>

                <h2>Welcome Back</h2>
                <p>Login to your YUMERA account.</p>

                <form onSubmit={handleSubmit(onSubmit)}>
                    <label>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter your email address"
                        {...register('email', {
                            required: 'Email is required',
                            pattern: {
                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                message: 'Enter a valid email address'
                            }
                        })}
                    />
                    <p className="error-message">{errors.email?.message}</p>

                    <label>Password</label>
                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Enter your password"
                            {...register('password', {
                                required: 'Password is required'
                            })}
                        />
                        <button
                            type="button"
                            className="password-toggle-btn"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword ? 'Hide password' : 'Show password'
                            }
                        >
                            {showPassword ? (
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                    <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                            ) : (
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                        </button>
                    </div>

                    <div className="forgot-password-wrapper">
                        <Link
                            to="/forgot-password"
                            state={{ email: getValues('email') }}
                            className="forgot-password-link"
                        >
                            Forgot Password?
                        </Link>
                    </div>

                    {/* Displays login errors returned by the backend or Google */}
                    {serverError && (
                        <p className="error-message">{serverError}</p>
                    )}

                    {/* Disables login while the backend request is processing */}
                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'LOGGING IN...' : 'LOGIN →'}
                    </button>

                    {/* Google Sign-In */}
                    <div className="auth-divider">
                        <span>OR</span>
                    </div>

                    <div className="google-login-wrapper">
                        <GoogleLogin
                            onSuccess={handleGoogleLogin}
                            onError={() => {
                                console.error('Google popup closed or failed')
                                setServerError(
                                    'Google login failed. Please try again.'
                                )
                            }}
                        />
                    </div>

                    <p className="auth-signin">
                        Don't have an account? <Link to="/signup">Sign Up</Link>
                    </p>
                </form>
            </div>
        </AuthLayout>
    )
}

export default LoginPage
