import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import api from '../../../services/api'
import './SignupPage.css'

//----------------------------------------------------------
// Reset password page

function ResetPasswordPage() {
    const navigate = useNavigate()
    //Get verified email
    const location = useLocation()
    const [serverError, setServerError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const {
        register,
        handleSubmit,
        getValues,
        formState: { errors }
    } = useForm()

    // Sends the new password to the backend
    const onSubmit = async (data) => {
        try {
            setServerError('')
            setIsLoading(true)

            const response = await api.post('/auth/reset-password', {
                email: location.state?.email,
                newPassword: data.password
            })

            if (response.data.success) {
                navigate('/login', { replace: true })
            }
        } catch (error) {
            setServerError(
                error.response?.data?.message ||
                    'Unable to reset password. Please try again.'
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

                <h2>Reset Password</h2>
                <p>Create a new password for your account.</p>

                <form onSubmit={handleSubmit(onSubmit)}>
                    <label>New Password</label>
                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Enter new password"
                            {...register('password', {
                                required: 'Password is required',
                                validate: (value) =>
                                    (value.length >= 8 &&
                                        /[A-Z]/.test(value) &&
                                        /[0-9]/.test(value) &&
                                        /[^A-Za-z0-9]/.test(value)) ||
                                    'Password must contain at least 8 characters, one uppercase letter, one number and one special symbol'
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
                    <p className="error-message">{errors.password?.message}</p>

                    <label>Confirm Password</label>
                    <div className="password-input-wrapper">
                        <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="Confirm new password"
                            {...register('confirmPassword', {
                                required: 'Please confirm your password',
                                validate: (value) =>
                                    value === getValues('password') ||
                                    'Passwords do not match'
                            })}
                        />
                        <button
                            type="button"
                            className="password-toggle-btn"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            aria-label={
                                showConfirmPassword
                                    ? 'Hide password'
                                    : 'Show password'
                            }
                        >
                            {showConfirmPassword ? (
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
                    <p className="error-message">
                        {errors.confirmPassword?.message}
                    </p>

                    {/* Displays password reset errors from the backend */}
                    {serverError && (
                        <p className="error-message">{serverError}</p>
                    )}

                    {/* Disables submission while the password reset request is processing */}
                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'RESETTING...' : 'RESET PASSWORD →'}
                    </button>
                </form>

                <p className="auth-signin">
                    <Link to="/login">← Back to Login</Link>
                </p>
            </div>
        </AuthLayout>
    )
}

export default ResetPasswordPage
