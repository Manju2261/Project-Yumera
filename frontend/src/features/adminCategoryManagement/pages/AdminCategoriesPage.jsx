import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import api from '../../../services/api'
import AdminLayout from '../../../layouts/AdminLayout'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import DebouncedSearch from '../../../components/common/DebouncedSearch'
import './AdminCategoriesPage.css'

//.......................................................

function AdminCategoriesPage() {
    const [activeTab, setActiveTab] = useState('categories')
    const [items, setItems] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [serverError, setServerError] = useState('')
    const [modalError, setModalError] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [searchKey, setSearchKey] = useState(0)
    const [selectedCategoryId, setSelectedCategoryId] = useState('')
    const [selectedStatus, setSelectedStatus] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    const handleDebouncedSearch = useCallback((value) => {
        setSearchTerm(value)
        setCurrentPage(1)
    }, [])
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        limit: 5
    })
    const [allCategories, setAllCategories] = useState([])
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingItem, setEditingItem] = useState(null)
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm({ mode: 'onTouched' })
    const [confirmTarget, setConfirmTarget] = useState(null)

    //------------------------------------------------------------------------
    //fetch Data From Backend

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true)
            const endpoint =
                activeTab === 'categories'
                    ? '/admin/categories'
                    : '/admin/categories/subcategories'

            const params = { page: currentPage, limit: 5, search: searchTerm }
            if (activeTab === 'subcategories') {
                if (selectedCategoryId) params.categoryId = selectedCategoryId
                if (selectedStatus) params.status = selectedStatus
            }

            const res = await api.get(endpoint, { params })
            const list =
                activeTab === 'categories'
                    ? res.data.categories
                    : res.data.subcategories

            setItems(list || [])
            setPagination(
                res.data.pagination || {
                    currentPage: 1,
                    totalPages: 1,
                    limit: 5
                }
            )
            setServerError('')
        } catch (err) {
            setServerError(
                err.response?.data?.message || 'Failed to load data.'
            )
        } finally {
            setIsLoading(false)
        }
    }, [activeTab, currentPage, searchTerm, selectedCategoryId, selectedStatus])

    const handleTabChange = (tab) => {
        setActiveTab(tab)
        setSearchTerm('')
        setSearchKey((prev) => prev + 1)
        setSelectedCategoryId('')
        setSelectedStatus('')
        setCurrentPage(1)
    }

    const loadParentCategories = useCallback(async () => {
        try {
            const res = await api.get('/admin/categories', {
                params: { page: 1, limit: 50 }
            })
            setAllCategories(res.data.categories || [])
        } catch (err) {
            console.error('Failed to load parent categories:', err)
        }
    }, [])

    useEffect(() => {
        const initLoad = async () => {
            await fetchData()
            await loadParentCategories()
        }
        initLoad()
    }, [fetchData, loadParentCategories])
    const openAddModal = () => {
        setEditingItem(null)
        setModalError('')
        reset({ name: '', description: '', categoryId: '', isActive: 'true' })
        setIsFormOpen(true)
    }

    const openEditModal = (item) => {
        setEditingItem(item)
        setModalError('')
        reset({
            name: item.name,
            description: item.description || '',
            categoryId: item.categoryId?._id || item.categoryId || '',
            isActive: String(item.isActive)
        })
        setIsFormOpen(true)
    }

    const onSubmit = async (data) => {
        try {
            setModalError('')
            const isActiveBool = data.isActive === 'true'

            if (activeTab === 'categories') {
                const payload = {
                    name: data.name.trim(),
                    isActive: isActiveBool
                }
                if (editingItem) {
                    await api.patch(
                        `/admin/categories/${editingItem._id}`,
                        payload
                    )
                } else {
                    await api.post('/admin/categories', payload)
                }
            } else {
                const payload = {
                    categoryId: data.categoryId,
                    name: data.name.trim(),
                    description: data.description?.trim() || '',
                    isActive: isActiveBool
                }
                if (editingItem) {
                    await api.patch(
                        `/admin/categories/subcategories/${editingItem._id}`,
                        payload
                    )
                } else {
                    await api.post('/admin/categories/subcategories', payload)
                }
            }
            setIsFormOpen(false)
            fetchData()
            loadParentCategories()
        } catch (err) {
            setModalError(err.response?.data?.message || 'Already existing.')
        }
    }

    const confirmToggleActive = async () => {
        if (!confirmTarget) return
        try {
            if (activeTab === 'categories') {
                if (confirmTarget.isActive) {
                    await api.patch(
                        `/admin/categories/${confirmTarget._id}/delete`
                    )
                } else {
                    await api.patch(`/admin/categories/${confirmTarget._id}`, {
                        isActive: true
                    })
                }
            } else {
                if (confirmTarget.isActive) {
                    await api.patch(
                        `/admin/categories/subcategories/${confirmTarget._id}/delete`
                    )
                } else {
                    await api.patch(
                        `/admin/categories/subcategories/${confirmTarget._id}`,
                        { isActive: true }
                    )
                }
            }
            setConfirmTarget(null)
            fetchData()
        } catch (err) {
            setServerError(
                err.response?.data?.message || 'Status update failed.'
            )
            setConfirmTarget(null)
        }
    }

    //---------------------------------------------------------------------------------
    //Backend Search, Clear Button & Pagination

    return (
        <AdminLayout>
            <div className="admin-users-page">
                <div className="admin-page-header">
                    <h1>Category Management</h1>
                    <p>
                        Manage Men & Women categories and fragrance
                        subcategories
                    </p>
                </div>

                <div className="category-tabs">
                    <button
                        type="button"
                        className={`category-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
                        onClick={() => handleTabChange('categories')}
                    >
                        Main Categories
                    </button>
                    <button
                        type="button"
                        className={`category-tab-btn ${activeTab === 'subcategories' ? 'active' : ''}`}
                        onClick={() => handleTabChange('subcategories')}
                    >
                        Subcategories
                    </button>
                </div>

                <div className="category-toolbar">
                    <div className="category-filters-group">
                        <div className="admin-search-box" style={{ margin: 0 }}>
                            <DebouncedSearch
                                key={searchKey}
                                placeholder={`Search ${activeTab}...`}
                                onSearch={handleDebouncedSearch}
                            />
                        </div>

                        {activeTab === 'subcategories' && (
                            <>
                                <select
                                    className="category-filter-select"
                                    value={selectedCategoryId}
                                    onChange={(e) => {
                                        setSelectedCategoryId(e.target.value)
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
                                    onChange={(e) => {
                                        setSelectedStatus(e.target.value)
                                        setCurrentPage(1)
                                    }}
                                >
                                    <option value="">All Status</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        className="category-add-btn"
                        onClick={openAddModal}
                    >
                        + Add{' '}
                        {activeTab === 'categories'
                            ? 'Category'
                            : 'Subcategory'}
                    </button>
                </div>
                {serverError && (
                    <p className="admin-error-banner">{serverError}</p>
                )}

                <div className="admin-table-card">
                    {isLoading ? (
                        <p className="admin-loading">Loading...</p>
                    ) : items.length === 0 ? (
                        <p className="admin-empty">No {activeTab} found.</p>
                    ) : (
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    {activeTab === 'subcategories' && (
                                        <th>Parent Category</th>
                                    )}
                                    {activeTab === 'subcategories' && (
                                        <th>Description</th>
                                    )}
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item._id}>
                                        <td>{item.name}</td>
                                        {activeTab === 'subcategories' && (
                                            <td>
                                                {item.categoryId?.name || '-'}
                                            </td>
                                        )}
                                        {activeTab === 'subcategories' && (
                                            <td>{item.description || '-'}</td>
                                        )}
                                        <td>
                                            <span
                                                className={`status-badge ${item.isActive ? 'active' : 'blocked'}`}
                                            >
                                                {item.isActive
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
                                                        openEditModal(item)
                                                    }
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className={
                                                        item.isActive
                                                            ? 'block-btn'
                                                            : 'unblock-btn'
                                                    }
                                                    onClick={() =>
                                                        setConfirmTarget(item)
                                                    }
                                                >
                                                    {item.isActive
                                                        ? 'Delete'
                                                        : 'Restore'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {pagination.totalPages > 1 && (
                    <div className="admin-pagination">
                        <span>
                            Page {pagination.currentPage} of{' '}
                            {pagination.totalPages}
                        </span>
                        <div className="pagination-controls">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage((p) => p - 1)}
                            >
                                Previous
                            </button>
                            <button
                                type="button"
                                disabled={currentPage >= pagination.totalPages}
                                onClick={() => setCurrentPage((p) => p + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {isFormOpen && (
                    <div className="category-modal-backdrop">
                        <div className="category-modal">
                            <h3>
                                {editingItem ? 'Edit' : 'Add'}{' '}
                                {activeTab === 'categories'
                                    ? 'Category'
                                    : 'Subcategory'}
                            </h3>
                            {modalError && (
                                <p className="admin-error-banner">
                                    {modalError}
                                </p>
                            )}
                            <form onSubmit={handleSubmit(onSubmit)}>
                                {activeTab === 'subcategories' && (
                                    <div className="category-form-group">
                                        <label>Parent Category</label>
                                        <select
                                            {...register('categoryId', {
                                                required:
                                                    'Parent category is required'
                                            })}
                                        >
                                            <option value="">
                                                Select Category
                                            </option>
                                            {allCategories.map((cat) => (
                                                <option
                                                    key={cat._id}
                                                    value={cat._id}
                                                >
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.categoryId && (
                                            <p className="error-message">
                                                {errors.categoryId.message}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="category-form-group">
                                    <label>Name</label>
                                    <input
                                        type="text"
                                        maxLength={50}
                                        placeholder="Enter name"
                                        {...register('name', {
                                            required: 'Name is required',
                                            validate: (value) => {
                                                const trimmed = value.trim()
                                                if (!trimmed)
                                                    return 'Name cannot be empty'
                                                if (trimmed.length < 3)
                                                    return 'Name must be at least 3 characters'
                                                if (trimmed.length > 20)
                                                    return 'Name cannot exceed 20 characters'
                                                if (
                                                    !/^[A-Za-z\s&]+$/.test(
                                                        trimmed
                                                    )
                                                )
                                                    return 'Name should contain only letters and &'
                                                return true
                                            }
                                        })}
                                    />
                                    {errors.name && (
                                        <p className="error-message">
                                            {errors.name.message}
                                        </p>
                                    )}
                                </div>

                                {activeTab === 'subcategories' && (
                                    <div className="category-form-group">
                                        <label>Description</label>
                                        <textarea
                                            rows="3"
                                            maxLength={300}
                                            placeholder="Enter description"
                                            {...register('description', {
                                                validate: (value) => {
                                                    const trimmed =
                                                        value?.trim() || ''
                                                    if (
                                                        trimmed &&
                                                        trimmed.length < 5
                                                    ) {
                                                        return 'Description must be at least 5 characters'
                                                    }
                                                    return true
                                                }
                                            })}
                                        />
                                        {errors.description && (
                                            <p className="error-message">
                                                {errors.description.message}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="category-form-group">
                                    <label>Status</label>
                                    <select {...register('isActive')}>
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </div>

                                <div className="category-modal-actions">
                                    <button
                                        type="button"
                                        className="edit-btn"
                                        onClick={() => setIsFormOpen(false)}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="category-add-btn"
                                    >
                                        {editingItem
                                            ? 'Save Changes'
                                            : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {confirmTarget && (
                    <ConfirmationModal
                        title={
                            confirmTarget.isActive
                                ? 'Soft Delete Item'
                                : 'Restore Item'
                        }
                        message={`Are you sure you want to ${confirmTarget.isActive ? 'soft delete' : 'restore'} "${confirmTarget.name}"?`}
                        onConfirm={confirmToggleActive}
                        onCancel={() => setConfirmTarget(null)}
                    />
                )}
            </div>
        </AdminLayout>
    )
}

export default AdminCategoriesPage
