const SuccessMessage = Object.freeze({
    OPERATION_SUCCESS: "Operation completed successfully",
    REGISTER_SUCCESS: "Registration successful",
    LOGIN_SUCCESS: "Login successful",
    LOGOUT_SUCCESS: "Logged out successfully",
    DATA_FETCHED: "Data fetched successfully",

    // Profile & Address
    PROFILE_FETCHED: "User profile fetched successfully",
    PROFILE_UPDATED: "Profile updated successfully",
    PROFILE_IMAGE_UPDATED: "Profile image updated successfully",
    ADDRESS_ADDED: "Address added successfully",
    ADDRESS_UPDATED: "Address updated successfully",
    ADDRESS_DELETED: "Address deleted successfully",
    DEFAULT_ADDRESS_UPDATED: "Default address updated successfully",

    // Email & OTP
    OTP_SENT:
        "OTP sent to your email. Please verify your email to complete registration",
    OTP_RESENT: "A new OTP has been sent to your email",
    EMAIL_VERIFIED: "Email verified successfully",
    PASSWORD_RESET_SUCCESS: "Password reset successfully",

    // Admin
    ADMIN_LOGIN_SUCCESS: "Admin login successful",
    ADMIN_LOGOUT_SUCCESS: "Admin logout successful",
    USER_BLOCKED: "User blocked successfully",
    USER_UNBLOCKED: "User unblocked successfully",
});

const ErrorMessage = Object.freeze({
    INTERNAL_SERVER_ERROR: "Internal server error",
    USER_NOT_FOUND: "User not found. Please login again.",
    UNAUTHORIZED: "Authentication required. Please login.",
    FORBIDDEN: "Access denied.",
    INVALID_TOKEN: "Invalid or expired token. Please login again.",
});

export { SuccessMessage, ErrorMessage };
export default SuccessMessage;
