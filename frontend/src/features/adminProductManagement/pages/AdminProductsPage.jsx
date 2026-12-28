import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../services/api'
import AdminLayout from '../../../layouts/AdminLayout'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import DebouncedSearch from '../../../components/common/DebouncedSearch'
import './AdminProductsPage.css'

function AdminProductsPage() {
    const navigate = useNavigate()

    // Product List & Status
    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [serverError, setServerError] = useState('')

    // Search, Filter & Pagination
    const [searchTerm, setSearchTerm] = useState('')
    const [allCategories, setAllCategories] = useState([])
    const [selectedCategoryId, setSelectedCategoryId] = useState('')
    const [selectedStatus, setSelectedStatus] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalProducts: 0,
        limit: 5
    })

    // Delete / Restore Confirmation Modal & Reload Trigger
    const [confirmProduct, setConfirmProduct] = useState(null)
    const [reloadCount, setReloadCount] = useState(0)

    // Variant Selection & Stock Inputs
    const [selectedVariants, setSelectedVariants] = useState({})
    const [stockInputs, setStockInputs] = useState({})
    const [updatingVariantId, setUpdatingVariantId] = useState(null)
    const [stockSuccessMsg, setStockSuccessMsg] = useState('')

    // Load Categories for Filter
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const res = await api.get('/admin/categories', {
                    params: { page: 1, limit: 50 }
                })
                setAllCategories(res.data.categories || [])
            } catch (error) {
                console.error('Failed to load categories:', error)
            }
        }
        loadCategories()
    }, [])

    // -------------------------------------------------------------
    // LOAD PRODUCTS (Search + Filter + Pagination) ----------------
    useEffect(() => {
        const loadProducts = async () => {
            try {
                setIsLoading(true)
                const params = {
                    page: currentPage,
                    limit: 5,
                    search: searchTerm
                }
                if (selectedCategoryId) params.categoryId = selectedCategoryId
                if (selectedStatus) params.status = selectedStatus

                const response = await api.get('/admin/products', { params })
                const loadedProducts = response.data.products || []
                setProducts(loadedProducts)

                const initialStockInputs = {}
                loadedProducts.forEach((productItem) => {
                    ;(productItem.variants || []).forEach((variant) => {
                        initialStockInputs[variant._id] = variant.stock
                    })
                })
                setStockInputs(initialStockInputs)

                setPagination(
                    response.data.pagination || {
                        currentPage: 1,
                        totalPages: 1,
                        totalProducts: 0,
                        limit: 5
                    }
                )
                setServerError('')
            } catch (error) {
                setServerError(
                    error.response?.data?.message || 'Failed to load products.'
                )
            } finally {
                setIsLoading(false)
            }
        }
        loadProducts()
    }, [
        currentPage,
        searchTerm,
        selectedCategoryId,
        selectedStatus,
        reloadCount
    ])

    // -------------------------------------------------------------------------------
    // SEARCH HANDLER

    const handleDebouncedSearch = useCallback((value) => {
        setSearchTerm(value)
        setCurrentPage(1)
    }, [])

    // ---------------------------------------------------------------------------------
    // DELETE / RESTORE PRODUCT

    const confirmToggleProductStatus = async () => {
        if (!confirmProduct) return
        try {
            if (confirmProduct.isActive) {
                await api.patch(`/admin/products/${confirmProduct._id}/delete`)
            } else {
                await api.patch(`/admin/products/${confirmProduct._id}`, {
                    isActive: true
                })
            }
            setConfirmProduct(null)
            setReloadCount((previousCount) => previousCount + 1)
        } catch (error) {
            setServerError(
                error.response?.data?.message ||
                    'Failed to update product status.'
            )
            setConfirmProduct(null)
        }
    }

    // ------------------------------------------------------------------
    // VARIANT STOCK UPDATE & BADGE

    const handleStockInputChange = (variantId, value) => {
        setStockInputs((prev) => ({
            ...prev,
            [variantId]: value
        }))
    }

    const handleUpdateVariantStock = async (variantId) => {
        const newStock = Number(stockInputs[variantId])
        if (!Number.isInteger(newStock) || newStock < 0) {
            setServerError('Stock must be a whole number (0 or greater).')
            return
        }

        setUpdatingVariantId(variantId)
        setServerError('')
        setStockSuccessMsg('')
        try {
            await api.patch(`/admin/inventory/${variantId}`, {
                stock: newStock
            })
            setStockSuccessMsg('Stock updated successfully.')
            setReloadCount((previousCount) => previousCount + 1)
        } catch (error) {
            setServerError(
                error.response?.data?.message || 'Failed to update stock.'
            )
        } finally {
            setUpdatingVariantId(null)
        }
    }

    const getStockStatus = (stock) => {
        if (stock === 0) return { label: 'Out of Stock', className: 'out' }
        if (stock <= 5) return { label: 'Low Stock', className: 'low' }
        return { label: 'In Stock', className: 'in' }
    }

    // ------------------------------------------------------------------
    // OFFER %

    const getOfferPercent = (price, discountPrice) => {
        if (!discountPrice || discountPrice >= price) return '-'
        return `${Math.round(((price - discountPrice) / price) * 100)}%`
    }

    return (
        <AdminLayout>
            <div className="admin-users-page">
                <div className="admin-page-header">
                    <h1>Product Management</h1>
                    <p>Manage your YUMERA perfume products and inventory.</p>
                </div>

                {/* Search, Filter & Add Product */}
                <div className="category-toolbar">
                    <div className="category-filters-group">
                        <div className="admin-search-box" style={{ margin: 0 }}>
                            <DebouncedSearch
                                placeholder="Search by product name or product ID..."
                                onSearch={handleDebouncedSearch}
                            />
                        </div>

                        <select
                            className="category-filter-select"
                            value={selectedCategoryId}
                            onChange={(event) => {
                                setSelectedCategoryId(event.target.value)
                                setCurrentPage(1)
                            }}
                        >
                            <option value="">All Categories</option>
                            {allCategories.map((cat) => (
                                <option key={cat._id} value={cat._id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>

                        <select
                            className="category-filter-select"
                            value={selectedStatus}
                            onChange={(event) => {
                                setSelectedStatus(event.target.value)
                                setCurrentPage(1)
                            }}
                        >
                            <option value="">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    <button
                        type="button"
                        className="category-add-btn"
                        onClick={() => navigate('/admin/products/add')}
                    >
                        + ADD PRODUCT
                    </button>
                </div>

                {serverError && (
                    <p className="admin-error-banner">{serverError}</p>
                )}
                {stockSuccessMsg && (
                    <p className="admin-success-banner">{stockSuccessMsg}</p>
                )}

                {/* Product Table */}
                <div className="admin-table-card">
                    {isLoading ? (
                        <p className="admin-loading">Loading...</p>
                    ) : products.length === 0 ? (
                        <p className="admin-empty">No products found.</p>
                    ) : (
                        <table className="admin-table products-table">
                            <thead>
                                <tr>
                                    <th>PRODUCT</th>
                                    <th>CATEGORY</th>
                                    <th>VARIANT</th>
                                    <th>PRICE (₹)</th>
                                    <th>OFFER</th>
                                    <th>STOCK</th>
                                    <th>LISTED STATUS</th>
                                    <th>ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => {
                                    const variants = product.variants || []
                                    const activeVariantId =
                                        selectedVariants[product._id] ||
                                        variants[0]?._id
                                    const activeVariant =
                                        variants.find(
                                            (v) => v._id === activeVariantId
                                        ) ||
                                        variants[0] ||
                                        null

                                    const displayPrice = activeVariant
                                        ? activeVariant.price
                                        : product.discountPrice || product.price
                                    const originalPrice = activeVariant
                                        ? activeVariant.originalPrice
                                        : product.price
                                    const displayStock = activeVariant
                                        ? activeVariant.stock
                                        : product.stock
                                    const stockInfo =
                                        getStockStatus(displayStock)

                                    return (
                                        <tr key={product._id}>
                                            <td>
                                                <div className="product-cell">
                                                    <img
                                                        src={
                                                            product.signedImageUrl ||
                                                            'https://via.placeholder.com/42'
                                                        }
                                                        alt={product.name}
                                                        className="product-thumb"
                                                    />
                                                    <div>
                                                        <span>
                                                            {product.name}
                                                        </span>
                                                        <small className="product-id-sub">
                                                            ID:{' '}
                                                            {product._id
                                                                .slice(-6)
                                                                .toUpperCase()}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                {product.subcategoryId
                                                    ?.categoryId?.name ||
                                                    '-'}{' '}
                                                /{' '}
                                                {product.subcategoryId?.name ||
                                                    '-'}
                                            </td>
                                            <td>
                                                {variants.length === 0 ? (
                                                    <span>-</span>
                                                ) : (
                                                    <select
                                                        className="variant-select"
                                                        value={
                                                            activeVariant?._id ||
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            setSelectedVariants(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    [product._id]:
                                                                        e.target
                                                                            .value
                                                                })
                                                            )
                                                        }
                                                    >
                                                        {variants.map(
                                                            (variant) => (
                                                                <option
                                                                    key={
                                                                        variant._id
                                                                    }
                                                                    value={
                                                                        variant._id
                                                                    }
                                                                >
                                                                    {
                                                                        variant.size
                                                                    }
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                )}
                                            </td>
                                            <td>₹{displayPrice}</td>
                                            <td>
                                                <span className="offer-badge">
                                                    {getOfferPercent(
                                                        originalPrice,
                                                        displayPrice
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                {activeVariant ? (
                                                    <div className="variant-stock-row">
                                                        <span
                                                            className={`variant-stock-pill ${stockInfo.className}`}
                                                        >
                                                            {stockInfo.label}
                                                        </span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            className="variant-stock-input"
                                                            value={
                                                                stockInputs[
                                                                    activeVariant
                                                                        ._id
                                                                ] ??
                                                                activeVariant.stock
                                                            }
                                                            onChange={(e) =>
                                                                handleStockInputChange(
                                                                    activeVariant._id,
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            className="variant-update-btn"
                                                            disabled={
                                                                updatingVariantId ===
                                                                activeVariant._id
                                                            }
                                                            onClick={() =>
                                                                handleUpdateVariantStock(
                                                                    activeVariant._id
                                                                )
                                                            }
                                                        >
                                                            {updatingVariantId ===
                                                            activeVariant._id
                                                                ? '...'
                                                                : 'Update'}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span>{displayStock}</span>
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={`status-badge ${product.isActive ? 'active' : 'blocked'}`}
                                                >
                                                    {product.isActive
                                                        ? 'Active'
                                                        : 'Deleted'}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="action-btn-group">
                                                    <button
                                                        type="button"
                                                        className="edit-btn"
                                                        onClick={() =>
                                                            navigate(
                                                                `/admin/products/edit/${product._id}`,
                                                                {
                                                                    state: {
                                                                        product
                                                                    }
                                                                }
                                                            )
                                                        }
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={
                                                            product.isActive
                                                                ? 'block-btn'
                                                                : 'unblock-btn'
                                                        }
                                                        onClick={() =>
                                                            setConfirmProduct(
                                                                product
                                                            )
                                                        }
                                                    >
                                                        {product.isActive
                                                            ? 'Delete'
                                                            : 'Restore'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="admin-pagination">
                        <span>
                            Page {pagination.currentPage} of{' '}
                            {pagination.totalPages} ({pagination.totalProducts}{' '}
                            products)
                        </span>
                        <div className="pagination-controls">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    setCurrentPage(
                                        (previousPage) => previousPage - 1
                                    )
                                }
                            >
                                Previous
                            </button>
                            <button
                                type="button"
                                disabled={currentPage >= pagination.totalPages}
                                onClick={() =>
                                    setCurrentPage(
                                        (previousPage) => previousPage + 1
                                    )
                                }
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* Delete / Restore Modal */}
                {confirmProduct && (
                    <ConfirmationModal
                        title={
                            confirmProduct.isActive
                                ? 'Soft Delete Product'
                                : 'Restore Product'
                        }
                        message={`Are you sure you want to ${confirmProduct.isActive ? 'soft delete' : 'restore'} "${confirmProduct.name}"?`}
                        onConfirm={confirmToggleProductStatus}
                        onCancel={() => setConfirmProduct(null)}
                    />
                )}
            </div>
        </AdminLayout>
    )
}

export default AdminProductsPage
