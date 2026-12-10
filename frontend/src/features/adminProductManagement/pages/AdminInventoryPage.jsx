import { useCallback, useEffect, useState } from "react"
import api from "../../../services/api"
import AdminLayout from "../../../layouts/AdminLayout"
import DebouncedSearch from "../../../components/common/DebouncedSearch"
import "./AdminInventory.css"

function AdminInventoryPage() {
    const [items, setItems] = useState([])
    const [summary, setSummary] = useState({
        totalVariants: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
    })
    const [stockInputs, setStockInputs] = useState({})
    const [loading, setLoading] = useState(true)
    const [updatingId, setUpdatingId] = useState(null)
    const [errorMsg, setErrorMsg] = useState("")
    const [successMsg, setSuccessMsg] = useState("")

    const [searchText, setSearchText] = useState("")
    const [searchKey, setSearchKey] = useState(0)
    const [stockFilter, setStockFilter] = useState("all")
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalItems, setTotalItems] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        let isMounted = true

        const fetchInventory = async () => {
            try {
                const response = await api.get("/admin/inventory", {
                    params: {
                        page: currentPage,
                        limit: 10,
                        search: searchText,
                        stockFilter,
                    },
                })

                if (isMounted) {
                    const fetchedItems = response.data.items || []
                    setItems(fetchedItems)
                    setSummary(response.data.summary || {
                        totalVariants: 0,
                        lowStockCount: 0,
                        outOfStockCount: 0,
                    })
                    setTotalPages(response.data.totalPages || 1)
                    setTotalItems(response.data.totalItems || 0)

                    // ഓരോ row-ന്റെയും input box-ൽ ഇപ്പോഴത്തെ stock വെക്കുക
                    const initialInputs = {}
                    fetchedItems.forEach((item) => {
                        initialInputs[item._id] = item.stock
                    })
                    setStockInputs(initialInputs)
                    setErrorMsg("")
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMsg(error.response?.data?.message || "Failed to load inventory")
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchInventory()

        return () => {
            isMounted = false
        }
    }, [currentPage, searchText, stockFilter, refreshKey])

    const handleDebouncedSearch = useCallback((value) => {
        setLoading(true)
        setSearchText(value)
        setCurrentPage(1)
    }, [])

    const handleFilterChange = (event) => {
        setLoading(true)
        setStockFilter(event.target.value)
        setCurrentPage(1)
    }

    const handleClear = () => {
        setLoading(true)
        setSearchText("")
        setSearchKey((prev) => prev + 1)
        setStockFilter("all")
        setCurrentPage(1)
    }

    const handleStockInputChange = (variantId, value) => {
        setStockInputs((prev) => ({
            ...prev,
            [variantId]: value,
        }))
    }

    const handleUpdateStock = async (variantId) => {
        const newStock = Number(stockInputs[variantId])
        if (!Number.isInteger(newStock) || newStock < 0) {
            setErrorMsg("Stock must be a whole number (0 or greater)")
            return
        }

        setUpdatingId(variantId)
        setErrorMsg("")
        setSuccessMsg("")
        try {
            await api.patch(`/admin/inventory/${variantId}`, { stock: newStock })
            setSuccessMsg("Stock updated successfully")
            setRefreshKey((prev) => prev + 1)
        } catch (error) {
            setErrorMsg(error.response?.data?.message || "Failed to update stock")
        } finally {
            setUpdatingId(null)
        }
    }

    const getStockBadge = (stock) => {
        if (stock === 0) return { label: "Out of Stock", className: "ai-badge ai-badge-out" }
        if (stock <= 5) return { label: "Low Stock", className: "ai-badge ai-badge-low" }
        return { label: "In Stock", className: "ai-badge ai-badge-in" }
    }

    return (
        <AdminLayout>
            <div className="ai-container">
                <div className="ai-header">
                    <span className="ai-breadcrumb">ADMINISTRATION / INVENTORY</span>
                    <h1 className="ai-title">INVENTORY MANAGEMENT</h1>
                    <p className="ai-subtitle">Monitor and update stock levels across all product variants.</p>
                </div>

                {/* Summary Cards */}
                <div className="ai-stats-grid">
                    <div className="ai-stat-card">
                        <span className="ai-stat-label">TOTAL VARIANTS</span>
                        <strong className="ai-stat-value">{summary.totalVariants}</strong>
                    </div>
                    <div className="ai-stat-card">
                        <span className="ai-stat-label">LOW STOCK (1–5)</span>
                        <strong className="ai-stat-value ai-text-amber">{summary.lowStockCount}</strong>
                    </div>
                    <div className="ai-stat-card">
                        <span className="ai-stat-label">OUT OF STOCK (0)</span>
                        <strong className="ai-stat-value ai-text-red">{summary.outOfStockCount}</strong>
                    </div>
                </div>

                {/* Search & Filter Toolbar */}
                <div className="ai-toolbar">
                    <DebouncedSearch
                        key={searchKey}
                        className="ai-search-input"
                        placeholder="Search by Product Name, Size or SKU..."
                        onSearch={handleDebouncedSearch}
                    />

                    <div className="ai-filters">
                        <select
                            className="ai-select"
                            value={stockFilter}
                            onChange={handleFilterChange}
                        >
                            <option value="all">All Stock Levels</option>
                            <option value="in_stock">In Stock (&gt; 5)</option>
                            <option value="low_stock">Low Stock (1–5)</option>
                            <option value="out_of_stock">Out of Stock (0)</option>
                        </select>

                        {(searchText || stockFilter !== "all") && (
                            <button
                                type="button"
                                className="ai-clear-btn"
                                onClick={handleClear}
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {errorMsg && <div className="ai-alert">{errorMsg}</div>}
                {successMsg && <div className="ai-success">{successMsg}</div>}

                {/* Inventory Table */}
                <div className="ai-table-card">
                    {loading ? (
                        <div className="ai-empty">Loading inventory...</div>
                    ) : items.length === 0 ? (
                        <div className="ai-empty">No variants found matching your filters.</div>
                    ) : (
                        <>
                            <div className="ai-table-wrap">
                                <table className="ai-table">
                                    <thead>
                                        <tr>
                                            <th>PRODUCT</th>
                                            <th>SIZE &amp; SKU</th>
                                            <th>PRICE</th>
                                            <th>STATUS</th>
                                            <th>STOCK QUANTITY</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {items.map((item) => {
                                            const badge = getStockBadge(item.stock)
                                            const isChanged = Number(stockInputs[item._id]) !== item.stock

                                            return (
                                                <tr key={item._id}>
                                                    <td>
                                                        <div className="ai-product-cell">
                                                            <img
                                                                src={item.imageUrl || "/placeholder.png"}
                                                                alt={item.productName}
                                                                className="ai-product-img"
                                                            />
                                                            <span className="ai-product-name">
                                                                {item.productName}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="ai-variant-size">{item.size}</div>
                                                        {item.sku && (
                                                            <div className="ai-variant-sku">SKU: {item.sku}</div>
                                                        )}
                                                    </td>
                                                    <td className="ai-price">
                                                        ₹{Number(item.price || 0).toLocaleString("en-IN")}
                                                    </td>
                                                    <td>
                                                        <span className={badge.className}>{badge.label}</span>
                                                    </td>
                                                    <td>
                                                        <div className="ai-stock-edit">
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                className="ai-stock-input"
                                                                value={stockInputs[item._id] ?? item.stock}
                                                                onChange={(event) =>
                                                                    handleStockInputChange(item._id, event.target.value)
                                                                }
                                                            />
                                                            <button
                                                                type="button"
                                                                className="ai-update-btn"
                                                                disabled={!isChanged || updatingId === item._id}
                                                                onClick={() => handleUpdateStock(item._id)}
                                                            >
                                                                {updatingId === item._id ? "Saving..." : "Update"}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="ai-pagination-bar">
                                <span className="ai-pagination-info">
                                    Showing {items.length} of {totalItems} variants
                                </span>

                                <div className="ai-pagination-controls">
                                    <button
                                        type="button"
                                        className="ai-page-btn"
                                        disabled={currentPage === 1}
                                        onClick={() => {
                                            setLoading(true)
                                            setCurrentPage(currentPage - 1)
                                        }}
                                    >
                                        Previous
                                    </button>

                                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNum) => (
                                        <button
                                            key={pageNum}
                                            type="button"
                                            className={`ai-page-btn ${currentPage === pageNum ? "active" : ""}`}
                                            onClick={() => {
                                                setLoading(true)
                                                setCurrentPage(pageNum)
                                            }}
                                        >
                                            {pageNum}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="ai-page-btn"
                                        disabled={currentPage === totalPages}
                                        onClick={() => {
                                            setLoading(true)
                                            setCurrentPage(currentPage + 1)
                                        }}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AdminLayout>
    )
}

export default AdminInventoryPage