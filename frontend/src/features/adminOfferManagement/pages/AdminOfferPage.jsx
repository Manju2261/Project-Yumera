import { useEffect, useState } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import api from '../../../services/api'
import '../../adminCouponManagement/pages/AdminCoupons.css'

const INITIAL_FORM = {
    name: '',
    offerType: 'product',
    productId: '',
    categoryId: '',
    discountPercentage: '',
    expiryDate: ''
}

function AdminOffersPage() {
    const [offers, setOffers] = useState([])
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [form, setForm] = useState(INITIAL_FORM)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')
    const [deleteId, setDeleteId] = useState(null)

    const refreshOffers = async () => {
        const res = await api.get('/admin/offers')
        setOffers(res.data.offers || [])
    }

    useEffect(() => {
        const loadData = async () => {
            try {
                const [offersRes, productsRes, categoriesRes] =
                    await Promise.all([
                        api.get('/admin/offers'),
                        api.get('/admin/products?limit=50'),
                        api.get('/admin/categories')
                    ])
                setOffers(offersRes.data.offers || [])
                setProducts(productsRes.data.products || [])
                setCategories(categoriesRes.data.categories || [])
            } catch (err) {
                setErrorMsg(
                    err.response?.data?.message || 'Failed to load offers data'
                )
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }))
    }

    const handleCreate = async (event) => {
        event.preventDefault()
        setErrorMsg('')
        setSuccessMsg('')

        if (!form.name.trim() || form.name.trim().length < 3) {
            setErrorMsg('Offer name must be at least 3 characters')
            return
        }
        if (form.offerType === 'product' && !form.productId) {
            setErrorMsg('Please select a product')
            return
        }
        if (form.offerType === 'category' && !form.categoryId) {
            setErrorMsg('Please select a category')
            return
        }
        const pct = Number(form.discountPercentage)
        if (!pct || pct < 1 || pct > 90) {
            setErrorMsg('Discount percentage must be between 1 and 90')
            return
        }
        if (!form.expiryDate) {
            setErrorMsg('Please select an expiry date')
            return
        }

        setSubmitting(true)
        try {
            await api.post('/admin/offers', {
                name: form.name.trim(),
                offerType: form.offerType,
                productId: form.offerType === 'product' ? form.productId : null,
                categoryId:
                    form.offerType === 'category' ? form.categoryId : null,
                discountPercentage: pct,
                expiryDate: form.expiryDate
            })
            setForm(INITIAL_FORM)
            setSuccessMsg('Offer created successfully')
            await refreshOffers()
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Failed to create offer')
        } finally {
            setSubmitting(false)
        }
    }

    const handleToggle = async (offerId) => {
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const res = await api.patch(`/admin/offers/${offerId}/toggle`)
            setSuccessMsg(res.data.message)
            await refreshOffers()
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Failed to update offer')
        }
    }

    const handleDelete = async () => {
        if (!deleteId) return
        setErrorMsg('')
        setSuccessMsg('')
        try {
            await api.delete(`/admin/offers/${deleteId}`)
            setSuccessMsg('Offer deleted successfully')
            await refreshOffers()
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Failed to delete offer')
        } finally {
            setDeleteId(null)
        }
    }

    return (
        <AdminLayout>
            <div className="ac-page">
                <div className="ac-header">
                    <h1>Offer Management</h1>
                    <p>
                        Create Product or Category offers. The largest active
                        discount applies automatically at checkout.
                    </p>
                </div>

                {errorMsg && <div className="ac-alert error">{errorMsg}</div>}
                {successMsg && (
                    <div className="ac-alert success">{successMsg}</div>
                )}

                {/* Create Offer Form */}
                <section className="ac-card">
                    <h2>Create New Offer</h2>
                    <form onSubmit={handleCreate} noValidate>
                        <div className="ac-form-grid">
                            <div className="ac-field">
                                <label>Offer Name *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Festive Sale"
                                    value={form.name}
                                    onChange={(e) =>
                                        handleChange('name', e.target.value)
                                    }
                                />
                            </div>

                            <div className="ac-field">
                                <label>Offer Type *</label>
                                <select
                                    value={form.offerType}
                                    onChange={(e) =>
                                        handleChange(
                                            'offerType',
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="product">
                                        Product Offer
                                    </option>
                                    <option value="category">
                                        Category Offer
                                    </option>
                                </select>
                            </div>

                            {form.offerType === 'product' ? (
                                <div className="ac-field">
                                    <label>Select Product *</label>
                                    <select
                                        value={form.productId}
                                        onChange={(e) =>
                                            handleChange(
                                                'productId',
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            -- Choose Product --
                                        </option>
                                        {products.map((p) => (
                                            <option key={p._id} value={p._id}>
                                                {p.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <div className="ac-field">
                                    <label>Select Category *</label>
                                    <select
                                        value={form.categoryId}
                                        onChange={(e) =>
                                            handleChange(
                                                'categoryId',
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            -- Choose Category --
                                        </option>
                                        {categories.map((c) => (
                                            <option key={c._id} value={c._id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="ac-field">
                                <label>Discount (%) *</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="90"
                                    placeholder="e.g. 20"
                                    value={form.discountPercentage}
                                    onChange={(e) =>
                                        handleChange(
                                            'discountPercentage',
                                            e.target.value
                                        )
                                    }
                                />
                            </div>

                            <div className="ac-field">
                                <label>Expiry Date *</label>
                                <input
                                    type="date"
                                    value={form.expiryDate}
                                    onChange={(e) =>
                                        handleChange(
                                            'expiryDate',
                                            e.target.value
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="ac-form-actions">
                            <button
                                type="submit"
                                className="ac-btn-primary"
                                disabled={submitting}
                            >
                                {submitting ? 'CREATING...' : '+ CREATE OFFER'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Offers List */}
                <section className="ac-card">
                    <h2>All Offers</h2>
                    {loading ? (
                        <div className="ac-empty">Loading offers...</div>
                    ) : offers.length === 0 ? (
                        <div className="ac-empty">No offers created yet.</div>
                    ) : (
                        <div className="ac-table-wrap">
                            <table className="ac-table">
                                <thead>
                                    <tr>
                                        <th>Offer Name</th>
                                        <th>Type</th>
                                        <th>Target</th>
                                        <th>Discount</th>
                                        <th>Expiry</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {offers.map((offer) => (
                                        <tr key={offer._id}>
                                            <td>
                                                <strong>{offer.name}</strong>
                                            </td>
                                            <td
                                                style={{
                                                    textTransform: 'capitalize'
                                                }}
                                            >
                                                {offer.offerType}
                                            </td>
                                            <td>
                                                {offer.offerType === 'product'
                                                    ? offer.productId?.name ||
                                                      'Deleted Product'
                                                    : offer.categoryId?.name ||
                                                      'Deleted Category'}
                                            </td>
                                            <td>
                                                <span className="ac-code">
                                                    {offer.discountPercentage}%
                                                    OFF
                                                </span>
                                            </td>
                                            <td>
                                                {new Date(
                                                    offer.expiryDate
                                                ).toLocaleDateString('en-IN')}
                                            </td>
                                            <td>
                                                <span
                                                    className={`ac-badge ${offer.isActive ? 'active' : 'inactive'}`}
                                                >
                                                    {offer.isActive
                                                        ? 'Active'
                                                        : 'Inactive'}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="ac-actions">
                                                    <button
                                                        type="button"
                                                        className="ac-btn-small"
                                                        onClick={() =>
                                                            handleToggle(
                                                                offer._id
                                                            )
                                                        }
                                                    >
                                                        {offer.isActive
                                                            ? 'Disable'
                                                            : 'Enable'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="ac-btn-small danger"
                                                        onClick={() =>
                                                            setDeleteId(
                                                                offer._id
                                                            )
                                                        }
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            {deleteId && (
                <ConfirmationModal
                    message="Are you sure you want to delete this offer?"
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteId(null)}
                />
            )}
        </AdminLayout>
    )
}

export default AdminOffersPage
