import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import api from "../../../services/api"
import AdminLayout from "../../../layouts/AdminLayout"
import ConfirmationModal from "../../../components/common/ConfirmationModal"
import "./AdminProductsPage.css"

function AdminProductsPage() {
    const navigate = useNavigate()

    // Product List & Status
    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [serverError, setServerError] = useState("")

    // Search, Filter & Pagination
    const [searchTerm, setSearchTerm] = useState("")
    const [allCategories, setAllCategories] = useState([])
    const [selectedCategoryId, setSelectedCategoryId] = useState("")
    const [selectedStatus, setSelectedStatus] = useState("")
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

    // Load Categories for Filter
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const res = await api.get("/admin/categories", { params: { page: 1, limit: 50 } })
                setAllCategories(res.data.categories || [])
            } catch (error) {
                console.error("Failed to load categories:", error)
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
                const params = { page: currentPage, limit: 5, search: searchTerm }
                if (selectedCategoryId) params.categoryId = selectedCategoryId
                if (selectedStatus) params.status = selectedStatus

                const response = await api.get("/admin/products", { params })
                setProducts(response.data.products || [])
                setPagination(
                    response.data.pagination || { currentPage: 1, totalPages: 1, totalProducts: 0, limit: 5 }
                )
                setServerError("")
            } catch (error) {
                setServerError(error.response?.data?.message || "Failed to load products.")
            } finally {
                setIsLoading(false)
            }
        }
        loadProducts()
    }, [currentPage, searchTerm, selectedCategoryId, selectedStatus, reloadCount])

    // -------------------------------------------------------------------------------
    // SEARCH HANDLERS 

    const handleSearchChange = (event) => {
        setSearchTerm(event.target.value)
        setCurrentPage(1)
    }

    const handleClearSearch = () => {
        setSearchTerm("")
        setCurrentPage(1)
    }

    // ---------------------------------------------------------------------------------
    // DELETE / RESTORE PRODUCT 

    const confirmToggleProductStatus = async () => {
        if (!confirmProduct) return
        try {
            if (confirmProduct.isActive) {
                await api.patch(`/admin/products/${confirmProduct._id}/delete`)
            } else {
                await api.patch(`/admin/products/${confirmProduct._id}`, { isActive: true })
            }
            setConfirmProduct(null)
            setReloadCount((previousCount) => previousCount + 1)
        } catch (error) {
            setServerError(error.response?.data?.message || "Failed to update product status.")
            setConfirmProduct(null)
        }
    }

    // ------------------------------------------------------------------
    // OFFER % 

    const getOfferPercent = (price, discountPrice) => {
        if (!discountPrice || discountPrice >= price) return "-"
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
                        <div className="admin-search-box" style={{ display: "flex", alignItems: "center", margin: 0 }}>
                            <input
                                type="text"
                                placeholder="Search by product name or product ID..."
                                value={searchTerm}
                                onChange={handleSearchChange}
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    className="search-clear-btn"
                                    onClick={handleClearSearch}
                                    aria-label="Clear search"
                                >
                                    ✕
                                </button>
                            )}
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
                        onClick={() => navigate("/admin/products/add")}
                    >
                        + ADD PRODUCT
                    </button>
                </div>

                {serverError && <p className="admin-error-banner">{serverError}</p>}

                {/* Product Table */}
                <div className="admin-table-card">
                    {isLoading ? (
                        <p className="admin-loading">Loading...</p>
                    ) : products.length === 0 ? (
                        <p className="admin-empty">No products found.</p>
                    ) : (
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>PRODUCT</th>
                                    <th>PRODUCT ID</th>
                                    <th>CATEGORY</th>
                                    <th>PRICE (₹)</th>
                                    <th>STOCK</th>
                                    <th>LISTED STATUS</th>
                                    <th>OFFER</th>
                                    <th>ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product._id}>
                                        <td>
                                            <div className="product-cell">
                                                <img
                                                    src={product.signedImageUrl || "https://via.placeholder.com/42"}
                                                    alt={product.name}
                                                    className="product-thumb"
                                                />
                                                <span>{product.name}</span>
                                            </div>
                                        </td>
                                        <td>{product._id.slice(-6).toUpperCase()}</td>
                                        <td>
                                            {product.subcategoryId?.categoryId?.name || "-"} / {product.subcategoryId?.name || "-"}
                                        </td>
                                        <td>₹{product.discountPrice || product.price}</td>
                                        <td>{product.stock}</td>
                                        <td>
                                            <span className={`status-badge ${product.isActive ? "active" : "blocked"}`}>
                                                {product.isActive ? "Active" : "Deleted"}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="offer-badge">
                                                {getOfferPercent(product.price, product.discountPrice)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="action-btn-group">
                                                <button
                                                    type="button"
                                                    className="edit-btn"
                                                    onClick={() =>
                                                        navigate(`/admin/products/edit/${product._id}`, {
                                                            state: { product }
                                                        })
                                                    }
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className={product.isActive ? "block-btn" : "unblock-btn"}
                                                    onClick={() => setConfirmProduct(product)}
                                                >
                                                    {product.isActive ? "Delete" : "Restore"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="admin-pagination">
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setCurrentPage((previousPage) => previousPage - 1)}
                        >
                            Previous
                        </button>
                        <span>
                            page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalProducts} products)
                        </span>
                        <button
                            type="button"
                            disabled={currentPage >= pagination.totalPages}
                            onClick={() => setCurrentPage((previousPage) => previousPage + 1)}
                        >
                            Next
                        </button>
                    </div>
                )}

                {/* Delete / Restore Modal */}
                {confirmProduct && (
                    <ConfirmationModal
                        title={confirmProduct.isActive ? "Soft Delete Product" : "Restore Product"}
                        message={`Are you sure you want to ${confirmProduct.isActive ? "soft delete" : "restore"} "${confirmProduct.name}"?`}
                        onConfirm={confirmToggleProductStatus}
                        onCancel={() => setConfirmProduct(null)}
                    />
                )}
            </div>
        </AdminLayout>
    )
}

export default AdminProductsPage