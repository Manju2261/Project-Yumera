import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../../../services/api'
import Navbar from '../../../components/common/Navbar'
import Footer from '../../../components/common/Footer'
import './ShopPage.css'
//-------------------------------------------------------------------

function ShopPage({ defaultCategoryName = '' }) {
    const navigate = useNavigate()
    const { isAuthenticated } = useSelector((state) => state.auth)

    // Product List & Loading
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)

    // Search
    const [searchInput, setSearchInput] = useState('')
    const [search, setSearch] = useState('')

    // Filter
    const [categories, setCategories] = useState([])
    const [subcategories, setSubcategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState('')
    const [selectedSubcategory, setSelectedSubcategory] = useState('')
    const [minPrice, setMinPrice] = useState('')
    const [maxPrice, setMaxPrice] = useState('')
    const [debouncedMinPrice, setDebouncedMinPrice] = useState('')
    const [debouncedMaxPrice, setDebouncedMaxPrice] = useState('')
    const [filtersReady, setFiltersReady] = useState(!defaultCategoryName)

    // Sorting
    const [sort, setSort] = useState('newest')

    // Pagination
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)

    // Wishlist
    const [wishlistIds, setWishlistIds] = useState([])
    const [wishlistMessage, setWishlistMessage] = useState('')

    //------------------------------------------------------------
    // WISHLIST

    useEffect(() => {
        if (!isAuthenticated) return

        const loadWishlist = async () => {
            try {
                const response = await api.get('/wishlist')
                if (response.data.success) {
                    const ids = (response.data.items || []).map(
                        (item) => item.productId
                    )
                    setWishlistIds(ids)
                }
            } catch {
                setWishlistIds([])
            }
        }
        loadWishlist()
    }, [isAuthenticated])

    const handleToggleWishlist = async (productId) => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        try {
            const { data } = await api.post('/wishlist/toggle', { productId })
            if (!data.success) return

            setWishlistIds((previousIds) =>
                data.added
                    ? [...previousIds, productId]
                    : previousIds.filter((id) => id !== productId)
            )
            setWishlistMessage(
                data.message ||
                    (data.added ? 'Added to wishlist' : 'Removed from wishlist')
            )
            setTimeout(() => setWishlistMessage(''), 2500)
            window.dispatchEvent(new Event('updateNavbarCounts'))
        } catch (error) {
            setWishlistMessage(
                error.response?.data?.message || 'Could not update wishlist'
            )
            setTimeout(() => setWishlistMessage(''), 2500)
        }
    }
    //--------------------------------------------------------------------------
    //  FILTER (Categories & Subcategories)

    useEffect(() => {
        const fetchFilters = async () => {
            try {
                const response = await api.get('/products/filters')
                const fetchedCategories = response.data.categories || []
                setCategories(fetchedCategories)
                setSubcategories(response.data.subcategories || [])

                if (defaultCategoryName) {
                    const matchedCategory =
                        fetchedCategories.find(
                            (category) =>
                                category.name.toLowerCase() ===
                                defaultCategoryName.toLowerCase()
                        ) ||
                        fetchedCategories.find((category) =>
                            category.name
                                .toLowerCase()
                                .includes(defaultCategoryName.toLowerCase())
                        )
                    setSelectedCategory(
                        matchedCategory ? matchedCategory._id : ''
                    )
                } else {
                    setSelectedCategory('')
                }

                setSelectedSubcategory('')
                setPage(1)
            } catch (error) {
                console.error('Failed to fetch filters:', error)
            } finally {
                setFiltersReady(true)
            }
        }
        fetchFilters()
    }, [defaultCategoryName])

    const filteredSubcategories = selectedCategory
        ? subcategories.filter(
              (subcategory) => subcategory.categoryId === selectedCategory
          )
        : subcategories

    const priceRangeError =
        minPrice !== '' &&
        maxPrice !== '' &&
        Number(minPrice) >= Number(maxPrice)
            ? 'Min price cannot exceed Max price'
            : ''

    useEffect(() => {
        if (priceRangeError) return
        if (minPrice === debouncedMinPrice && maxPrice === debouncedMaxPrice)
            return

        const timer = setTimeout(() => {
            setDebouncedMinPrice(minPrice)
            setDebouncedMaxPrice(maxPrice)
            setPage(1)
        }, 800)

        return () => clearTimeout(timer)
    }, [
        minPrice,
        maxPrice,
        debouncedMinPrice,
        debouncedMaxPrice,
        priceRangeError
    ])
    //-------------------------------------------------------------------------------------
    // PRODUCTS (Search, Filter, Sorting, Pagination)

    useEffect(() => {
        if (!filtersReady) return
        if (
            debouncedMinPrice !== '' &&
            debouncedMaxPrice !== '' &&
            Number(debouncedMinPrice) >= Number(debouncedMaxPrice)
        ) {
            return
        }

        const fetchProducts = async () => {
            setLoading(true)
            try {
                const params = {
                    page,
                    limit: 6,
                    sort
                }
                if (search) params.search = search
                if (selectedCategory) params.category = selectedCategory
                if (selectedSubcategory)
                    params.subcategory = selectedSubcategory
                if (debouncedMinPrice !== '')
                    params.minPrice = debouncedMinPrice
                if (debouncedMaxPrice !== '')
                    params.maxPrice = debouncedMaxPrice

                const response = await api.get('/products', { params })
                setProducts(response.data.products || [])
                setTotalPages(response.data.totalPages || 1)
                setTotal(response.data.total || 0)
            } catch (error) {
                console.error('Failed to fetch products:', error)
                setProducts([])
            } finally {
                setLoading(false)
            }
        }
        fetchProducts()
    }, [
        filtersReady,
        search,
        selectedCategory,
        selectedSubcategory,
        debouncedMinPrice,
        debouncedMaxPrice,
        sort,
        page
    ])

    //-----------------------------------------------------------------------------
    // SEARCH

    const handleSearchSubmit = (event) => {
        event.preventDefault()
        setPage(1)
        setSearch(searchInput.trim())
    }

    const handleClearSearch = () => {
        setSearchInput('')
        setSearch('')
        setPage(1)
    }
    //------------------------------------------------------------------
    // FILTER

    const handleCategoryChange = (categoryId) => {
        setSelectedCategory(categoryId)
        setSelectedSubcategory('')
        setPage(1)
    }

    const handleSubcategoryChange = (subcategoryId) => {
        setSelectedSubcategory(subcategoryId)
        setPage(1)
    }

    const blockInvalidNumberChars = (event) => {
        if (['-', '+', 'e', 'E'].includes(event.key)) {
            event.preventDefault()
        }
    }

    const handlePriceChange = (setterFunction, value) => {
        if (value !== '' && Number(value) < 0) return
        setterFunction(value)
    }

    const handleResetFilters = () => {
        setSearchInput('')
        setSearch('')
        setSelectedCategory('')
        setSelectedSubcategory('')
        setMinPrice('')
        setMaxPrice('')
        setDebouncedMinPrice('')
        setDebouncedMaxPrice('')
        setSort('newest')
        setPage(1)
    }
    //---------------------------------------------------------------------
    //  SORTING
    const handleSortChange = (newSort) => {
        setSort(newSort)
        setPage(1)
    }

    return (
        <div className="shop-page">
            <Navbar />

            <div className="shop-breadcrumb">
                <Link to="/">HOME</Link>
                <span>/</span>
                <span>
                    {defaultCategoryName
                        ? defaultCategoryName.toUpperCase()
                        : 'SHOP'}
                </span>
            </div>

            <section className="shop-hero-banner">
                <h1>
                    {defaultCategoryName === 'Men'
                        ? "Men's Fragrances"
                        : defaultCategoryName === 'Women'
                          ? "Women's Fragrances"
                          : 'Our Fragrance Collection'}
                </h1>
                <p>
                    {defaultCategoryName === 'Men'
                        ? 'Distinctive scents crafted for confidence, character, and every unforgettable moment.'
                        : defaultCategoryName === 'Women'
                          ? 'Timeless feminine scents crafted for grace, elegance, and every unforgettable moment.'
                          : 'Discover signature luxury scents crafted for every moment.'}
                </p>
            </section>

            <div className="shop-container">
                {/* FILTER - SIDEBAR */}
                <aside className="shop-sidebar">
                    <div className="filter-header">
                        <h3>Filters</h3>
                        <button
                            type="button"
                            className="clear-filters-btn"
                            onClick={handleResetFilters}
                        >
                            Clear All
                        </button>
                    </div>

                    <div className="filter-group">
                        <label>Category</label>
                        <select
                            value={selectedCategory}
                            onChange={(event) =>
                                handleCategoryChange(event.target.value)
                            }
                        >
                            <option value="">All Categories</option>
                            {categories.map((category) => (
                                <option key={category._id} value={category._id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Subcategory</label>
                        <select
                            value={selectedSubcategory}
                            onChange={(event) =>
                                handleSubcategoryChange(event.target.value)
                            }
                        >
                            <option value="">All Subcategories</option>
                            {filteredSubcategories.map((subcategory) => (
                                <option
                                    key={subcategory._id}
                                    value={subcategory._id}
                                >
                                    {subcategory.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Price Range (₹)</label>
                        <div className="price-inputs">
                            <input
                                type="number"
                                min="0"
                                placeholder="Min"
                                value={minPrice}
                                onKeyDown={blockInvalidNumberChars}
                                onChange={(event) =>
                                    handlePriceChange(
                                        setMinPrice,
                                        event.target.value
                                    )
                                }
                            />
                            <span>-</span>
                            <input
                                type="number"
                                min="0"
                                placeholder="Max"
                                value={maxPrice}
                                onKeyDown={blockInvalidNumberChars}
                                onChange={(event) =>
                                    handlePriceChange(
                                        setMaxPrice,
                                        event.target.value
                                    )
                                }
                            />
                        </div>
                        {priceRangeError && (
                            <p className="price-range-error">
                                {priceRangeError}
                            </p>
                        )}
                    </div>
                </aside>

                <main className="shop-main">
                    {/* SEARCH & SORTING TOOLBAR */}
                    <div className="shop-toolbar">
                        {/* Search */}
                        <form
                            className="shop-search-form"
                            onSubmit={handleSearchSubmit}
                        >
                            <input
                                type="text"
                                placeholder="Search perfumes or fragrance family..."
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    className="search-clear-btn"
                                    onClick={handleClearSearch}
                                    aria-label="Clear search"
                                >
                                    ✕
                                </button>
                            )}
                            <button type="submit" className="search-submit-btn">
                                Search
                            </button>
                        </form>

                        {/* Sorting */}
                        <div className="shop-sort-wrap">
                            <span className="shop-count">{total} Products</span>
                            <select
                                value={sort}
                                onChange={(event) =>
                                    handleSortChange(event.target.value)
                                }
                            >
                                <option value="newest">Newest</option>
                                <option value="price_asc">
                                    Price: Low to High
                                </option>
                                <option value="price_desc">
                                    Price: High to Low
                                </option>
                                <option value="name_asc">Name: A - Z</option>
                                <option value="name_desc">Name: Z - A</option>
                            </select>
                        </div>
                    </div>

                    {wishlistMessage && (
                        <div className="shop-toast">{wishlistMessage}</div>
                    )}

                    {/* PRODUCT GRID */}
                    {loading ? (
                        <div className="shop-status">Loading fragrances...</div>
                    ) : products.length === 0 ? (
                        <div className="shop-status">
                            <p>No fragrances found matching your filters.</p>
                            <button
                                type="button"
                                className="clear-filters-btn"
                                onClick={handleResetFilters}
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="shop-grid">
                            {products.map((product) => {
                                const hasDiscount =
                                    product.discountPrice !== null &&
                                    product.discountPrice < product.price
                                const displayPrice = hasDiscount
                                    ? product.discountPrice
                                    : product.price
                                const isWishlisted =
                                    isAuthenticated &&
                                    wishlistIds.includes(product._id)

                                return (
                                    <div
                                        key={product._id}
                                        className="shop-card"
                                    >
                                        <div className="shop-card-img-wrap">
                                            <Link
                                                to={`/product/${product._id}`}
                                                className="shop-card-link"
                                            >
                                                <img
                                                    src={product.imageUrl}
                                                    alt={product.name}
                                                />
                                            </Link>
                                            {product.stock === 0 && (
                                                <span className="shop-badge out-of-stock">
                                                    Out of Stock
                                                </span>
                                            )}
                                            {hasDiscount &&
                                                product.stock > 0 && (
                                                    <span className="shop-badge sale">
                                                        Offer
                                                    </span>
                                                )}
                                            <button
                                                type="button"
                                                className="shop-wishlist-btn"
                                                onClick={() =>
                                                    handleToggleWishlist(
                                                        product._id
                                                    )
                                                }
                                                aria-label={
                                                    isWishlisted
                                                        ? 'Remove from wishlist'
                                                        : 'Add to wishlist'
                                                }
                                            >
                                                <svg
                                                    width="18"
                                                    height="18"
                                                    viewBox="0 0 24 24"
                                                    fill={
                                                        isWishlisted
                                                            ? '#E12D39'
                                                            : 'none'
                                                    }
                                                    stroke={
                                                        isWishlisted
                                                            ? '#E12D39'
                                                            : '#102A43'
                                                    }
                                                    strokeWidth="1.8"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                                </svg>
                                            </button>
                                        </div>
                                        <Link
                                            to={`/product/${product._id}`}
                                            className="shop-card-link"
                                        >
                                            <div className="shop-card-body">
                                                <span className="shop-card-cat">
                                                    {
                                                        product.subcategoryId
                                                            ?.categoryId?.name
                                                    }{' '}
                                                    •{' '}
                                                    {
                                                        product.subcategoryId
                                                            ?.name
                                                    }
                                                </span>
                                                <h3 className="shop-card-title">
                                                    {product.name}
                                                </h3>
                                                {product.fragranceFamily && (
                                                    <p className="shop-card-family">
                                                        {
                                                            product.fragranceFamily
                                                        }
                                                    </p>
                                                )}
                                                <div className="shop-card-price">
                                                    <span className="current-price">
                                                        ₹{displayPrice}
                                                    </span>
                                                    {hasDiscount && (
                                                        <span className="original-price">
                                                            ₹{product.price}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    {/* PAGINATION */}
                    {totalPages > 1 && (
                        <div className="shop-pagination">
                            <button
                                type="button"
                                disabled={page === 1}
                                onClick={() =>
                                    setPage((previousPage) => previousPage - 1)
                                }
                            >
                                Prev
                            </button>
                            <span>
                                Page {page} of {totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={page === totalPages}
                                onClick={() =>
                                    setPage((previousPage) => previousPage + 1)
                                }
                            >
                                Next
                            </button>
                        </div>
                    )}
                </main>
            </div>

            <Footer />
        </div>
    )
}

export default ShopPage
