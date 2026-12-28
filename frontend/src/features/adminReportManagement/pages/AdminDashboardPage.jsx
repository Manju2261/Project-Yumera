import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../../layouts/AdminLayout'
import api from '../../../services/api'
import '../../adminCouponManagement/pages/AdminCoupons.css'

function AdminDashboardPage() {
    const [chartFilter, setChartFilter] = useState('yearly')
    const [summary, setSummary] = useState({
        totalOrders: 0,
        totalRevenue: 0,
        totalUsers: 0,
        totalProducts: 0
    })
    const [statusCounts, setStatusCounts] = useState({
        delivered: 0,
        shipped: 0,
        processing: 0
    })
    const [recentOrders, setRecentOrders] = useState([])
    const [chartData, setChartData] = useState([])
    const [topProducts, setTopProducts] = useState([])
    const [topCategories, setTopCategories] = useState([])
    const [topBrands, setTopBrands] = useState([])
    const [loading, setLoading] = useState(true)
    const [downloadingLedger, setDownloadingLedger] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')

    const loadDashboard = async (filter) => {
        setErrorMsg('')
        setLoading(true)
        try {
            const res = await api.get(
                `/admin/reports/dashboard?chartFilter=${filter}`
            )
            setSummary(
                res.data.summary || {
                    totalOrders: 0,
                    totalRevenue: 0,
                    totalUsers: 0,
                    totalProducts: 0
                }
            )
            setStatusCounts(
                res.data.statusCounts || {
                    delivered: 0,
                    shipped: 0,
                    processing: 0
                }
            )
            setRecentOrders(res.data.recentOrders || [])
            setChartData(res.data.chartData || [])
            setTopProducts(res.data.topProducts || [])
            setTopCategories(res.data.topCategories || [])
            setTopBrands(res.data.topBrands || [])
        } catch (err) {
            setErrorMsg(
                err.response?.data?.message || 'Failed to load dashboard'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const initDashboard = async () => {
            try {
                const res = await api.get(
                    '/admin/reports/dashboard?chartFilter=yearly'
                )
                setSummary(
                    res.data.summary || {
                        totalOrders: 0,
                        totalRevenue: 0,
                        totalUsers: 0,
                        totalProducts: 0
                    }
                )
                setStatusCounts(
                    res.data.statusCounts || {
                        delivered: 0,
                        shipped: 0,
                        processing: 0
                    }
                )
                setRecentOrders(res.data.recentOrders || [])
                setChartData(res.data.chartData || [])
                setTopProducts(res.data.topProducts || [])
                setTopCategories(res.data.topCategories || [])
                setTopBrands(res.data.topBrands || [])
            } catch (err) {
                setErrorMsg(
                    err.response?.data?.message || 'Failed to load dashboard'
                )
            } finally {
                setLoading(false)
            }
        }
        initDashboard()
    }, [])

    const handleFilterChange = (nextFilter) => {
        setChartFilter(nextFilter)
        loadDashboard(nextFilter)
    }

    const handleDownloadLedger = async () => {
        setErrorMsg('')
        setDownloadingLedger(true)
        try {
            const res = await api.get('/admin/reports/ledger/pdf', {
                responseType: 'blob'
            })
            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement('a')
            link.href = url
            link.download = 'yumera-ledger-book.pdf'
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        } catch {
            setErrorMsg('Failed to download Ledger Book PDF')
        } finally {
            setDownloadingLedger(false)
        }
    }

    const maxRevenue = Math.max(
        1,
        ...chartData.map((item) => item.revenue || 0)
    )

    return (
        <AdminLayout>
            <div className="ac-page">
                <div
                    className="ac-header"
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px'
                    }}
                >
                    <div>
                        <h1>Admin Dashboard</h1>
                        <p>
                            Overview of sales performance, top performers, and
                            ledger book.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="ac-btn-primary"
                        disabled={downloadingLedger}
                        onClick={handleDownloadLedger}
                    >
                        {downloadingLedger
                            ? 'GENERATING...'
                            : 'DOWNLOAD LEDGER BOOK (PDF)'}
                    </button>
                </div>

                {errorMsg && <div className="ac-alert error">{errorMsg}</div>}

                {/* Summary Cards */}
                <section
                    style={{
                        display: 'grid',
                        gridTemplateColumns:
                            'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '16px',
                        marginBottom: '24px'
                    }}
                >
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            TOTAL REVENUE
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '28px' }}>
                            ₹{summary.totalRevenue}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            TOTAL ORDERS
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '28px' }}>
                            {summary.totalOrders}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            TOTAL CUSTOMERS
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '28px' }}>
                            {summary.totalUsers}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            TOTAL PRODUCTS
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '28px' }}>
                            {summary.totalProducts}
                        </h2>
                    </div>
                </section>

                {/* Sales Chart with Filters */}
                <section className="ac-card">
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px',
                            marginBottom: '18px'
                        }}
                    >
                        <h2 style={{ margin: 0 }}>Sales Revenue Chart</h2>
                        <div className="ac-field">
                            <select
                                value={chartFilter}
                                onChange={(e) =>
                                    handleFilterChange(e.target.value)
                                }
                            >
                                <option value="yearly">Yearly (Months)</option>
                                <option value="monthly">Monthly (Days)</option>
                                <option value="weekly">
                                    Weekly (Last 7 Days)
                                </option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div className="ac-empty">Loading chart...</div>
                    ) : (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'flex-end',
                                gap: '8px',
                                height: '230px',
                                padding: '16px 8px 8px',
                                borderBottom: '1px solid #cbd5e1',
                                overflowX: 'auto'
                            }}
                        >
                            {chartData.map((bar) => {
                                const heightPct = Math.round(
                                    ((bar.revenue || 0) / maxRevenue) * 165
                                )
                                return (
                                    <div
                                        key={bar.label}
                                        style={{
                                            flex: '1 0 24px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'flex-end',
                                            height: '100%'
                                        }}
                                        title={`${bar.label}: ₹${bar.revenue} (${bar.orders} orders)`}
                                    >
                                        <span
                                            style={{
                                                fontSize: '10px',
                                                color: '#475569',
                                                marginBottom: '4px'
                                            }}
                                        >
                                            {bar.revenue > 0
                                                ? `₹${bar.revenue}`
                                                : ''}
                                        </span>
                                        <div
                                            style={{
                                                width: '100%',
                                                maxWidth: '34px',
                                                height: `${Math.max(4, heightPct)}px`,
                                                background:
                                                    bar.revenue > 0
                                                        ? '#0f172a'
                                                        : '#e2e8f0',
                                                borderRadius: '4px 4px 0 0',
                                                transition: 'height 0.3s ease'
                                            }}
                                        />
                                        <span
                                            style={{
                                                fontSize: '11px',
                                                color: '#64748b',
                                                marginTop: '6px'
                                            }}
                                        >
                                            {bar.label}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </section>

                {/* Order Status Breakdown & Recent Orders (Figma Reference) */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns:
                            'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '20px',
                        marginBottom: '24px'
                    }}
                >
                    <section className="ac-card" style={{ marginBottom: 0 }}>
                        <h2>Order Status</h2>
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '12px',
                                marginTop: '12px'
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    padding: '10px 12px',
                                    background: '#f0fdf4',
                                    borderRadius: '8px'
                                }}
                            >
                                <span>Delivered</span>
                                <strong>{statusCounts.delivered} Orders</strong>
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    padding: '10px 12px',
                                    background: '#eef4fa',
                                    borderRadius: '8px'
                                }}
                            >
                                <span>Shipped / Out for Delivery</span>
                                <strong>{statusCounts.shipped} Orders</strong>
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    padding: '10px 12px',
                                    background: '#faf8f4',
                                    borderRadius: '8px'
                                }}
                            >
                                <span>Processing / Pending</span>
                                <strong>
                                    {statusCounts.processing} Orders
                                </strong>
                            </div>
                        </div>
                    </section>

                    <section
                        className="ac-card"
                        style={{ marginBottom: 0, gridColumn: 'span 2' }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '12px'
                            }}
                        >
                            <h2 style={{ margin: 0 }}>Recent Orders</h2>
                            <Link
                                to="/admin/orders"
                                style={{
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    color: '#0f172a',
                                    textDecoration: 'none'
                                }}
                            >
                                VIEW ALL ORDERS →
                            </Link>
                        </div>
                        {recentOrders.length === 0 ? (
                            <div className="ac-empty">No recent orders.</div>
                        ) : (
                            <div className="ac-table-wrap">
                                <table className="ac-table">
                                    <thead>
                                        <tr>
                                            <th>Order ID</th>
                                            <th>Customer</th>
                                            <th>Date</th>
                                            <th>Amount</th>
                                            <th>Payment</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentOrders.map((order) => (
                                            <tr key={order._id}>
                                                <td>
                                                    <span className="ac-code">
                                                        #{order.orderNumber}
                                                    </span>
                                                </td>
                                                <td>
                                                    {order.userId?.name ||
                                                        'Customer'}
                                                </td>
                                                <td>
                                                    {new Date(
                                                        order.createdAt
                                                    ).toLocaleDateString(
                                                        'en-IN'
                                                    )}
                                                </td>
                                                <td>
                                                    <strong>
                                                        ₹{order.total}
                                                    </strong>
                                                </td>
                                                <td>{order.paymentMethod}</td>
                                                <td
                                                    style={{
                                                        textTransform:
                                                            'capitalize'
                                                    }}
                                                >
                                                    {order.status}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>

                {/* Top 10 Tables Grid */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns:
                            'repeat(auto-fit, minmax(300px, 1fr))',
                        gap: '20px'
                    }}
                >
                    {[
                        {
                            title: 'Best Selling Products (Top 10)',
                            items: topProducts
                        },
                        {
                            title: 'Best Selling Categories (Top 10)',
                            items: topCategories
                        },
                        {
                            title: 'Best Selling Brands / Families (Top 10)',
                            items: topBrands
                        }
                    ].map((section) => (
                        <section
                            key={section.title}
                            className="ac-card"
                            style={{ marginBottom: 0 }}
                        >
                            <h2>{section.title}</h2>
                            {section.items.length === 0 ? (
                                <div className="ac-empty">
                                    No sales data yet.
                                </div>
                            ) : (
                                <div className="ac-table-wrap">
                                    <table className="ac-table">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Name</th>
                                                <th>Sold</th>
                                                <th>Revenue</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {section.items.map((row, idx) => (
                                                <tr key={row.name}>
                                                    <td>{idx + 1}</td>
                                                    <td>
                                                        <strong>
                                                            {row.name}
                                                        </strong>
                                                    </td>
                                                    <td>{row.unitsSold}</td>
                                                    <td>₹{row.revenue}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ))}
                </div>
            </div>
        </AdminLayout>
    )
}

export default AdminDashboardPage
