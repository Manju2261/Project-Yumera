import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    withCredentials: true
    // HttpOnly Refresh Token share with browser
})

let adminRefreshPromise = null
let userRefreshPromise = null

// Axios Interceptor - When access token expires
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry
        ) {
            const requestUrl = originalRequest.url || ''

            // Handles protected admin requests.
            const isAdminRequest =
                requestUrl.startsWith('/admin/') &&
                !requestUrl.includes('/admin/login') &&
                !requestUrl.includes('/admin/refresh') &&
                !requestUrl.includes('/admin/logout')

            // Handles protected user requests.
            const isUserRequest =
                requestUrl.startsWith('/user/') ||
                requestUrl.startsWith('/cart') ||
                requestUrl.startsWith('/wishlist') ||
                requestUrl.startsWith('/orders') ||
                requestUrl.startsWith('/reviews') ||
                requestUrl.startsWith('/auth/profile') ||
                requestUrl.startsWith('/auth/change-password') ||
                requestUrl.includes('/auth/change-email/')

            if (isAdminRequest || isUserRequest) {
                originalRequest._retry = true

                try {
                    if (isAdminRequest) {
                        if (!adminRefreshPromise) {
                            adminRefreshPromise = api
                                .post('/admin/refresh')
                                .finally(() => {
                                    adminRefreshPromise = null
                                })
                        }
                        await adminRefreshPromise
                    } else {
                        if (!userRefreshPromise) {
                            userRefreshPromise = api
                                .post('/auth/refresh')
                                .finally(() => {
                                    userRefreshPromise = null
                                })
                        }
                        await userRefreshPromise
                    }

                    return api(originalRequest)
                } catch (refreshError) {
                    return Promise.reject(refreshError)
                }
            }
        }

        if (
            error.response?.status >= 500 &&
            window.location.pathname !== '/500'
        ) {
            window.location.href = '/500'
        }

        return Promise.reject(error)
    }
)
export default api
