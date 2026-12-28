import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/authentication/authSlice'
import shopReducer from './shopSlice'

const store = configureStore({
    reducer: {
        auth: authReducer,
        shop: shopReducer
    }
})

export default store
