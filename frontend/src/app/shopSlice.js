import { createSlice } from '@reduxjs/toolkit'

const shopSlice = createSlice({
    name: 'shop',
    initialState: {
        cartCount: 0,
        wishlistCount: 0
    },
    reducers: {
        setCartCount: (state, action) => {
            state.cartCount = action.payload
        },
        setWishlistCount: (state, action) => {
            state.wishlistCount = action.payload
        }
    }
})

export const { setCartCount, setWishlistCount } = shopSlice.actions
export default shopSlice.reducer
