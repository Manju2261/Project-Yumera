import { useEffect, useState } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import api from '../../../services/api'
import '../../adminCouponManagement/pages/AdminCoupons.css'

const ITEMS_PER_PAGE = 8

function AdminSalesReportPage() {
    const [filterType, setFilterType] = useState('daily')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [searchText, setSearchText] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [summary, setSummary] = useState({
        totalSalesCount: 0,
        totalOrderAmount: 0,
        totalOfferDiscount: 0,
        totalCouponDiscount: 0,
        totalDiscount: 0
    })
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [downloading, setDownloading] = useState('')
    const [errorMsg, setErrorMsg] = useState('')

    const buildQueryString = (type, start, end, search = searchText) => {
        const params = new URLSearchParams({ filterType: type })
        if (type === 'custom') {
            params.set('startDate', start)
            params.set('endDate', end)
        }
        if (search && search.trim()) {
            params.set('search', search.trim())
        }
        return params.toString()
    }

    const loadReport = async (
        type = filterType,
        start = startDate,
        end = endDate,
        search = searchText
    ) => {
        setErrorMsg('')
        if (type === 'custom') {
            if (!start || !end) {
                setErrorMsg('Please select both Start Date and End Date')
                return
            }
            if (new Date(start) > new Date(end)) {
                setErrorMsg('Start Date cannot be after End Date')
                return
            }
        }

        setLoading(true)
        try {
            const query = buildQueryString(type, start, end, search)
            const res = await api.get(`/admin/reports/sales?${query}`)
            setSummary(res.data.summary || {})
            setOrders(res.data.orders || [])
            setCurrentPage(1)
        } catch (err) {
            setErrorMsg(
                err.response?.data?.message || 'Failed to load sales report'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const loadInitialReport = async () => {
            try {
                const res = await api.get(
                    '/admin/reports/sales?filterType=daily'
                )
                setSummary(res.data.summary || {})
                setOrders(res.data.orders || [])
            } catch (err) {
                setErrorMsg(
                    err.response?.data?.message || 'Failed to load sales report'
                )
            } finally {
                setLoading(false)
            }
        }
        loadInitialReport()
    }, [])

    const handleFilterChange = (nextType) => {
        setFilterType(nextType)
        setErrorMsg('')
        if (nextType !== 'custom') {
            loadReport(nextType, '', '')
        }
    }

    const handleDownload = async (format) => {
        if (filterType === 'custom' && (!startDate || !endDate)) {
            setErrorMsg(
                'Please select both Start Date and End Date before downloading'
            )
            return
        }

        setErrorMsg('')
        setDownloading(format)
        try {
            const query = buildQueryString(filterType, startDate, endDate)
            const res = await api.get(
                `/admin/reports/sales/${format}?${query}`,
                {
                    responseType: 'blob'
                }
            )

            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement('a')
            link.href = url
            link.download =
                format === 'pdf'
                    ? `sales-report-${filterType}.pdf`
                    : `sales-report-${filterType}.xlsx`
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        } catch {
            setErrorMsg(`Failed to download ${format.toUpperCase()} report`)
        } finally {
            setDownloading('')
        }
    }

    return (
        <AdminLayout>
            <div className="ac-page">
                <div className="ac-header">
                    <h1>Sales Report</h1>
                    <p>
                        Filter orders by date range, view discounts &amp; coupon
                        deductions, and download PDF or Excel reports.
                    </p>
                </div>

                {errorMsg && <div className="ac-alert error">{errorMsg}</div>}

                {/* Filter & Download Bar */}
                <section className="ac-card">
                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '12px',
                            alignItems: 'end',
                            justifyContent: 'space-between'
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '12px',
                                alignItems: 'end'
                            }}
                        >
                            <div className="ac-field">
                                <label>Report Period</label>
                                <select
                                    value={filterType}
                                    onChange={(e) =>
                                        handleFilterChange(e.target.value)
                                    }
                                >
                                    <option value="daily">Daily (Today)</option>
                                    <option value="weekly">
                                        Weekly (Last 7 Days)
                                    </option>
                                    <option value="yearly">
                                        Yearly (This Year)
                                    </option>
                                    <option value="custom">
                                        Custom Date Range
                                    </option>
                                </select>
                            </div>

                            {filterType === 'custom' && (
                                <>
                                    <div className="ac-field">
                                        <label>Start Date</label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            max={endDate || undefined}
                                            onChange={(e) => {
                                                const nextStart = e.target.value
                                                setStartDate(nextStart)
                                                if (
                                                    endDate &&
                                                    nextStart > endDate
                                                ) {
                                                    setEndDate('')
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="ac-field">
                                        <label>End Date</label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            min={startDate || undefined}
                                            onChange={(e) =>
                                                setEndDate(e.target.value)
                                            }
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="ac-btn-primary"
                                        onClick={() =>
                                            loadReport(
                                                'custom',
                                                startDate,
                                                endDate
                                            )
                                        }
                                    >
                                        APPLY FILTER
                                    </button>
                                </>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="button"
                                className="ac-btn-primary"
                                disabled={Boolean(downloading)}
                                onClick={() => handleDownload('pdf')}
                            >
                                {downloading === 'pdf'
                                    ? 'DOWNLOADING...'
                                    : 'DOWNLOAD PDF'}
                            </button>
                            <button
                                type="button"
                                className="ac-btn-small"
                                style={{
                                    padding: '10px 18px',
                                    fontWeight: 600
                                }}
                                disabled={Boolean(downloading)}
                                onClick={() => handleDownload('excel')}
                            >
                                {downloading === 'excel'
                                    ? 'DOWNLOADING...'
                                    : 'DOWNLOAD EXCEL'}
                            </button>
                        </div>
                    </div>
                </section>

                {/* Summary Cards */}
                <section
                    style={{
                        display: 'grid',
                        gridTemplateColumns:
                            'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '16px',
                        marginBottom: '24px'
                    }}
                >
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            OVERALL SALES COUNT
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '26px' }}>
                            {summary.totalSalesCount}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            OVERALL ORDER AMOUNT
                        </span>
                        <h2 style={{ margin: '6px 0 0', fontSize: '26px' }}>
                            ₹{summary.totalOrderAmount}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            OFFER DISCOUNTS
                        </span>
                        <h2
                            style={{
                                margin: '6px 0 0',
                                fontSize: '26px',
                                color: '#b91c1c'
                            }}
                        >
                            ₹{summary.totalOfferDiscount}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            COUPON DEDUCTIONS
                        </span>
                        <h2
                            style={{
                                margin: '6px 0 0',
                                fontSize: '26px',
                                color: '#b91c1c'
                            }}
                        >
                            ₹{summary.totalCouponDiscount}
                        </h2>
                    </div>
                    <div className="ac-card" style={{ marginBottom: 0 }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                            TOTAL DISCOUNT
                        </span>
                        <h2
                            style={{
                                margin: '6px 0 0',
                                fontSize: '26px',
                                color: '#0f172a'
                            }}
                        >
                            ₹{summary.totalDiscount}
                        </h2>
                    </div>
                </section>

                {/* Orders Table with Search */}
                <section className="ac-card">
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px',
                            marginBottom: '16px'
                        }}
                    >
                        <h2 style={{ margin: 0 }}>Sales Details</h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault()
                                loadReport(
                                    filterType,
                                    startDate,
                                    endDate,
                                    searchText
                                )
                            }}
                            style={{
                                display: 'flex',
                                gap: '8px',
                                flexWrap: 'wrap'
                            }}
                        >
                            <input
                                type="text"
                                placeholder="Search by Order ID, Customer, or Product..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                style={{
                                    minWidth: '250px',
                                    padding: '9px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    fontSize: '13px'
                                }}
                            />
                            <button
                                type="submit"
                                className="ac-btn-primary"
                                style={{ padding: '8px 16px' }}
                            >
                                SEARCH
                            </button>
                            {searchText && (
                                <button
                                    type="button"
                                    className="ac-btn-small"
                                    onClick={() => {
                                        setSearchText('')
                                        loadReport(
                                            filterType,
                                            startDate,
                                            endDate,
                                            ''
                                        )
                                    }}
                                >
                                    Clear
                                </button>
                            )}
                        </form>
                    </div>

                    {loading ? (
                        <div className="ac-empty">Loading sales report...</div>
                    ) : orders.length === 0 ? (
                        <div className="ac-empty">
                            No orders found for the selected period.
                        </div>
                    ) : (
                        <>
                            <div className="ac-table-wrap">
                                <table className="ac-table">
                                    <thead>
                                        <tr
                                            style={{
                                                whiteSpace: 'nowrap',
                                                fontSize: '13px'
                                            }}
                                        >
                                            <th
                                                style={{ padding: '12px 10px' }}
                                            >
                                                Order ID
                                            </th>
                                            <th
                                                style={{ padding: '12px 10px' }}
                                            >
                                                Order Date
                                            </th>
                                            <th
                                                style={{ padding: '12px 10px' }}
                                            >
                                                Customer
                                            </th>
                                            <th
                                                style={{ padding: '12px 10px' }}
                                            >
                                                Product Name
                                            </th>
                                            <th
                                                style={{ padding: '12px 10px' }}
                                            >
                                                Discounts
                                            </th>
                                            <th
                                                style={{
                                                    padding: '12px 10px',
                                                    textAlign: 'right'
                                                }}
                                            >
                                                Amount
                                            </th>
                                            <th
                                                style={{
                                                    padding: '12px 10px',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                Payment
                                            </th>
                                            <th
                                                style={{
                                                    padding: '12px 10px',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders
                                            .slice(
                                                (currentPage - 1) *
                                                    ITEMS_PER_PAGE,
                                                currentPage * ITEMS_PER_PAGE
                                            )
                                            .map((order, rowIndex) => (
                                                <tr
                                                    key={order._id}
                                                    style={{
                                                        backgroundColor:
                                                            rowIndex % 2 === 1
                                                                ? '#f8fafc'
                                                                : '#ffffff',
                                                        borderBottom:
                                                            '1px solid #e2e8f0',
                                                        fontSize: '13px'
                                                    }}
                                                >
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle'
                                                        }}
                                                    >
                                                        <span
                                                            className="ac-code"
                                                            style={{
                                                                whiteSpace:
                                                                    'nowrap'
                                                            }}
                                                        >
                                                            #{order.orderNumber}
                                                        </span>
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle'
                                                        }}
                                                    >
                                                        {new Date(
                                                            order.createdAt
                                                        ).toLocaleDateString(
                                                            'en-IN'
                                                        )}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle'
                                                        }}
                                                    >
                                                        {order.userId?.name ||
                                                            'Customer'}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            verticalAlign:
                                                                'middle',
                                                            lineHeight: 1.55
                                                        }}
                                                    >
                                                        {(
                                                            order.productNames ||
                                                            '-'
                                                        )
                                                            .split(', ')
                                                            .map(
                                                                (
                                                                    productLine,
                                                                    index
                                                                ) => (
                                                                    <div
                                                                        key={
                                                                            index
                                                                        }
                                                                        style={{
                                                                            whiteSpace:
                                                                                'nowrap'
                                                                        }}
                                                                    >
                                                                        •{' '}
                                                                        {
                                                                            productLine
                                                                        }
                                                                    </div>
                                                                )
                                                            )}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle'
                                                        }}
                                                    >
                                                        <div>
                                                            Offer: ₹
                                                            {order.discount ||
                                                                0}
                                                        </div>
                                                        {order.couponCode && (
                                                            <div
                                                                style={{
                                                                    color: '#15803d',
                                                                    fontSize:
                                                                        '12px'
                                                                }}
                                                            >
                                                                {
                                                                    order.couponCode
                                                                }
                                                                : -₹
                                                                {order.couponDiscount ||
                                                                    0}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle',
                                                            textAlign: 'right'
                                                        }}
                                                    >
                                                        <strong>
                                                            ₹{order.total}
                                                        </strong>
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle',
                                                            textAlign: 'center'
                                                        }}
                                                    >
                                                        {order.paymentMethod}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding:
                                                                '12px 10px',
                                                            whiteSpace:
                                                                'nowrap',
                                                            verticalAlign:
                                                                'middle',
                                                            textAlign: 'center'
                                                        }}
                                                    >
                                                        <span
                                                            className="ac-badge active"
                                                            style={{
                                                                textTransform:
                                                                    'capitalize',
                                                                whiteSpace:
                                                                    'nowrap'
                                                            }}
                                                        >
                                                            {order.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>

                            {Math.ceil(orders.length / ITEMS_PER_PAGE) > 1 && (
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '12px',
                                        marginTop: '18px',
                                        paddingTop: '14px',
                                        borderTop: '1px solid #e2e8f0'
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: '13px',
                                            color: '#64748b'
                                        }}
                                    >
                                        Showing{' '}
                                        {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                                        –
                                        {Math.min(
                                            currentPage * ITEMS_PER_PAGE,
                                            orders.length
                                        )}{' '}
                                        of {orders.length} sales
                                    </span>

                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: '6px',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="ac-btn-small"
                                            disabled={currentPage === 1}
                                            onClick={() =>
                                                setCurrentPage((prev) =>
                                                    Math.max(1, prev - 1)
                                                )
                                            }
                                        >
                                            ← Previous
                                        </button>

                                        {Array.from(
                                            {
                                                length: Math.ceil(
                                                    orders.length /
                                                        ITEMS_PER_PAGE
                                                )
                                            },
                                            (_, idx) => idx + 1
                                        ).map((pageNum) => (
                                            <button
                                                key={pageNum}
                                                type="button"
                                                className="ac-btn-small"
                                                onClick={() =>
                                                    setCurrentPage(pageNum)
                                                }
                                                style={{
                                                    backgroundColor:
                                                        currentPage === pageNum
                                                            ? '#0f172a'
                                                            : '#ffffff',
                                                    color:
                                                        currentPage === pageNum
                                                            ? '#ffffff'
                                                            : '#0f172a',
                                                    borderColor:
                                                        currentPage === pageNum
                                                            ? '#0f172a'
                                                            : '#cbd5e1'
                                                }}
                                            >
                                                {pageNum}
                                            </button>
                                        ))}

                                        <button
                                            type="button"
                                            className="ac-btn-small"
                                            disabled={
                                                currentPage ===
                                                Math.ceil(
                                                    orders.length /
                                                        ITEMS_PER_PAGE
                                                )
                                            }
                                            onClick={() =>
                                                setCurrentPage((prev) =>
                                                    Math.min(
                                                        Math.ceil(
                                                            orders.length /
                                                                ITEMS_PER_PAGE
                                                        ),
                                                        prev + 1
                                                    )
                                                )
                                            }
                                        >
                                            Next →
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </AdminLayout>
    )
}

export default AdminSalesReportPage
