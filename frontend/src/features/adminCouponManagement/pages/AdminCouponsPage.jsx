import { useEffect, useState } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import ConfirmationModal from '../../../components/common/ConfirmationModal'
import api from '../../../services/api'
import './AdminCoupons.css'

const INITIAL_FORM = {
    code: '',
    discountType: 'percentage',
    discountValue: '',
    minOrderAmount: '',
    maxDiscount: '',
    expiryDate: '',
    usageLimit: ''
}

function AdminCouponsPage() {
    const [coupons, setCoupons] = useState([])
    const [form, setForm] = useState(INITIAL_FORM)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')
    const [deleteId, setDeleteId] = useState(null)

    const fetchCoupons = async () => {
        try {
            const res = await api.get('/admin/coupons')
            setCoupons(res.data.coupons || [])
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Failed to load coupons')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const loadInitialCoupons = async () => {
            try {
                const res = await api.get('/admin/coupons')
                setCoupons(res.data.coupons || [])
            } catch (err) {
                setErrorMsg(
                    err.response?.data?.message || 'Failed to load coupons'
                )
            } finally {
                setLoading(false)
            }
        }
        loadInitialCoupons()
    }, [])

    const handleChange = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: field === 'code' ? value.toUpperCase() : value
        }))
    }

    const handleCreate = async (event) => {
        event.preventDefault()
        setErrorMsg('')
        setSuccessMsg('')

        if (!form.code.trim() || form.code.trim().length < 3) {
            setErrorMsg('Coupon code must be at least 3 characters')
            return
        }
        if (!form.discountValue || Number(form.discountValue) <= 0) {
            setErrorMsg('Discount value must be greater than 0')
            return
        }
        if (
            form.discountType === 'percentage' &&
            Number(form.discountValue) > 90
        ) {
            setErrorMsg('Percentage discount cannot exceed 90%')
            return
        }
        if (!form.expiryDate) {
            setErrorMsg('Please select an expiry date')
            return
        }

        setSubmitting(true)
        try {
            await api.post('/admin/coupons', {
                code: form.code.trim(),
                discountType: form.discountType,
                discountValue: Number(form.discountValue),
                minOrderAmount: Number(form.minOrderAmount || 0),
                maxDiscount: Number(form.maxDiscount || 0),
                expiryDate: form.expiryDate,
                usageLimit: Number(form.usageLimit || 0)
            })
            setForm(INITIAL_FORM)
            setSuccessMsg('Coupon created successfully')
            fetchCoupons()
        } catch (err) {
            setErrorMsg(
                err.response?.data?.message || 'Failed to create coupon'
            )
        } finally {
            setSubmitting(false)
        }
    }

    const handleToggle = async (couponId) => {
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const res = await api.patch(`/admin/coupons/${couponId}/toggle`)
            setSuccessMsg(res.data.message)
            fetchCoupons()
        } catch (err) {
            setErrorMsg(
                err.response?.data?.message || 'Failed to update coupon'
            )
        }
    }

    const handleDelete = async () => {
        if (!deleteId) return
        setErrorMsg('')
        setSuccessMsg('')
        try {
            await api.delete(`/admin/coupons/${deleteId}`)
            setSuccessMsg('Coupon deleted successfully')
            fetchCoupons()
        } catch (err) {
            setErrorMsg(
                err.response?.data?.message || 'Failed to delete coupon'
            )
        } finally {
            setDeleteId(null)
        }
    }

    return (
        <AdminLayout>
            <div className="ac-page">
                <div className="ac-header">
                    <h1>Coupon Management</h1>
                    <p>
                        Create, manage, and delete discount coupons for
                        checkout.
                    </p>
                </div>

                {errorMsg && <div className="ac-alert error">{errorMsg}</div>}
                {successMsg && (
                    <div className="ac-alert success">{successMsg}</div>
                )}

                {/* Create Coupon Form */}
                <section className="ac-card">
                    <h2>Create New Coupon</h2>
                    <form onSubmit={handleCreate} noValidate>
                        <div className="ac-form-grid">
                            <div className="ac-field">
                                <label>Coupon Code *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. YUMERA10"
                                    maxLength={20}
                                    value={form.code}
                                    onChange={(e) =>
                                        handleChange('code', e.target.value)
                                    }
                                />
                            </div>

                            <div className="ac-field">
                                <label>Discount Type *</label>
                                <select
                                    value={form.discountType}
                                    onChange={(e) =>
                                        handleChange(
                                            'discountType',
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="percentage">
                                        Percentage (%)
                                    </option>
                                    <option value="fixed">
                                        Fixed Amount (₹)
                                    </option>
                                </select>
                            </div>

                            <div className="ac-field">
                                <label>Discount Value *</label>
                                <input
                                    type="number"
                                    min="1"
                                    placeholder={
                                        form.discountType === 'percentage'
                                            ? 'e.g. 15'
                                            : 'e.g. 200'
                                    }
                                    value={form.discountValue}
                                    onChange={(e) =>
                                        handleChange(
                                            'discountValue',
                                            e.target.value
                                        )
                                    }
                                />
                            </div>

                            <div className="ac-field">
                                <label>Min Order Amount (₹)</label>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="e.g. 999"
                                    value={form.minOrderAmount}
                                    onChange={(e) =>
                                        handleChange(
                                            'minOrderAmount',
                                            e.target.value
                                        )
                                    }
                                />
                            </div>

                            {form.discountType === 'percentage' && (
                                <div className="ac-field">
                                    <label>
                                        Max Discount (₹, 0 = no limit)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="e.g. 500"
                                        value={form.maxDiscount}
                                        onChange={(e) =>
                                            handleChange(
                                                'maxDiscount',
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>
                            )}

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

                            <div className="ac-field">
                                <label>Usage Limit (0 = unlimited)</label>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="e.g. 100"
                                    value={form.usageLimit}
                                    onChange={(e) =>
                                        handleChange(
                                            'usageLimit',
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
                                {submitting ? 'CREATING...' : '+ CREATE COUPON'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Coupons List Table */}
                <section className="ac-card">
                    <h2>All Coupons</h2>
                    {loading ? (
                        <div className="ac-empty">Loading coupons...</div>
                    ) : coupons.length === 0 ? (
                        <div className="ac-empty">No coupons created yet.</div>
                    ) : (
                        <div className="ac-table-wrap">
                            <table className="ac-table">
                                <thead>
                                    <tr>
                                        <th>Code</th>
                                        <th>Discount</th>
                                        <th>Min Order</th>
                                        <th>Expiry</th>
                                        <th>Used</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {coupons.map((coupon) => (
                                        <tr key={coupon._id}>
                                            <td>
                                                <span className="ac-code">
                                                    {coupon.code}
                                                </span>
                                            </td>
                                            <td>
                                                {coupon.discountType ===
                                                'percentage'
                                                    ? `${coupon.discountValue}%${coupon.maxDiscount > 0 ? ` (Max ₹${coupon.maxDiscount})` : ''}`
                                                    : `₹${coupon.discountValue} OFF`}
                                            </td>
                                            <td>₹{coupon.minOrderAmount}</td>
                                            <td>
                                                {new Date(
                                                    coupon.expiryDate
                                                ).toLocaleDateString('en-IN')}
                                            </td>
                                            <td>
                                                {coupon.usedCount}
                                                {coupon.usageLimit > 0
                                                    ? ` / ${coupon.usageLimit}`
                                                    : ''}
                                            </td>
                                            <td>
                                                <span
                                                    className={`ac-badge ${coupon.isActive ? 'active' : 'inactive'}`}
                                                >
                                                    {coupon.isActive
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
                                                                coupon._id
                                                            )
                                                        }
                                                    >
                                                        {coupon.isActive
                                                            ? 'Disable'
                                                            : 'Enable'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="ac-btn-small danger"
                                                        onClick={() =>
                                                            setDeleteId(
                                                                coupon._id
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
                    message="Are you sure you want to permanently delete this coupon?"
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteId(null)}
                />
            )}
        </AdminLayout>
    )
}

export default AdminCouponsPage
