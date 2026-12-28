import Order from "../../order/models/Order.js";
import OrderItem from "../../order/models/OrderItem.js";
import User from "../../authentication/models/User.js";
import Product from "../../product/models/Product.js";

const MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];

// Build chart bars for yearly, monthly, or weekly filter
const buildChartData = (orders, chartFilter) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    if (chartFilter === "yearly") {
        // 12 months of current year
        const buckets = MONTH_NAMES.map((label) => ({
            label,
            revenue: 0,
            orders: 0,
        }));
        for (const order of orders) {
            const d = new Date(order.createdAt);
            if (d.getFullYear() === currentYear) {
                const idx = d.getMonth();
                buckets[idx].revenue += order.total || 0;
                buckets[idx].orders += 1;
            }
        }
        return buckets;
    }

    if (chartFilter === "monthly") {
        // Days of current month grouped in 5-day intervals or all days
        const daysInMonth = new Date(
            currentYear,
            currentMonth + 1,
            0
        ).getDate();
        const buckets = Array.from({ length: daysInMonth }, (_, i) => ({
            label: `${i + 1}`,
            revenue: 0,
            orders: 0,
        }));
        for (const order of orders) {
            const d = new Date(order.createdAt);
            if (
                d.getFullYear() === currentYear &&
                d.getMonth() === currentMonth
            ) {
                const dayIndex = d.getDate() - 1;
                buckets[dayIndex].revenue += order.total || 0;
                buckets[dayIndex].orders += 1;
            }
        }
        return buckets;
    }

    // Weekly: last 7 days
    const buckets = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
        });
        buckets.push({ key, label, revenue: 0, orders: 0 });
    }

    for (const order of orders) {
        const key = new Date(order.createdAt).toISOString().slice(0, 10);
        const bucket = buckets.find((b) => b.key === key);
        if (bucket) {
            bucket.revenue += order.total || 0;
            bucket.orders += 1;
        }
    }
    return buckets;
};

// Helper to sort and return Top 10 from a map
const getTopTen = (map) => {
    return Object.values(map)
        .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
        .slice(0, 10);
};

export const getAdminDashboardService = async (chartFilter = "yearly") => {
    const [orders, totalUsers, totalProducts, recentOrders, orderItems] =
        await Promise.all([
            Order.find({
                status: { $nin: ["cancelled", "refunded", "returned"] },
            }).lean(),
            User.countDocuments({ role: "user" }),
            Product.countDocuments({ isActive: true }),
            Order.find()
                .populate("userId", "name")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),
            OrderItem.find({
                status: { $nin: ["cancelled", "refunded", "returned"] },
            })
                .populate({
                    path: "productId",
                    select: "name fragranceFamily subcategoryId",
                    populate: {
                        path: "subcategoryId",
                        select: "name categoryId",
                        populate: { path: "categoryId", select: "name" },
                    },
                })
                .lean(),
        ]);

    let totalRevenue = 0;
    for (const order of orders) {
        totalRevenue += order.total || 0;
    }

    const productMap = {};
    const categoryMap = {};
    const brandMap = {};

    for (const item of orderItems) {
        const qty = item.quantity || 0;
        const rev = (item.price || 0) * qty;

        // 1. Top Products
        const pId = String(item.productId?._id || item.name);
        if (!productMap[pId]) {
            productMap[pId] = {
                name: item.productId?.name || item.name,
                unitsSold: 0,
                revenue: 0,
            };
        }
        productMap[pId].unitsSold += qty;
        productMap[pId].revenue += rev;

        // 2. Top Categories
        const catName =
            item.productId?.subcategoryId?.categoryId?.name || "Uncategorized";
        if (!categoryMap[catName]) {
            categoryMap[catName] = { name: catName, unitsSold: 0, revenue: 0 };
        }
        categoryMap[catName].unitsSold += qty;
        categoryMap[catName].revenue += rev;

        // 3. Top Brands / Fragrance Collections
        const brandName =
            item.productId?.fragranceFamily?.trim() || "YUMERA Signature";
        if (!brandMap[brandName]) {
            brandMap[brandName] = { name: brandName, unitsSold: 0, revenue: 0 };
        }
        brandMap[brandName].unitsSold += qty;
        brandMap[brandName].revenue += rev;
    }

    const statusCounts = {
        delivered: orders.filter((o) => o.status === "delivered").length,
        shipped: orders.filter(
            (o) => o.status === "shipped" || o.status === "out for delivery"
        ).length,
        processing: orders.filter(
            (o) => o.status === "processing" || o.status === "pending"
        ).length,
    };

    return {
        summary: {
            totalOrders: orders.length,
            totalRevenue,
            totalUsers,
            totalProducts,
        },
        statusCounts,
        recentOrders,
        chartFilter,
        chartData: buildChartData(orders, chartFilter),
        topProducts: getTopTen(productMap),
        topCategories: getTopTen(categoryMap),
        topBrands: getTopTen(brandMap),
    };
};

// Ledger Book Data (Credits from Orders, Debits from Refunds)
export const getLedgerEntriesService = async () => {
    const orders = await Order.find().sort({ createdAt: 1 }).lean();
    const entries = [];
    let runningBalance = 0;

    for (const order of orders) {
        if (
            order.paymentStatus === "paid" ||
            order.paymentStatus === "refunded"
        ) {
            const amount = order.total || 0;
            if (amount > 0) {
                runningBalance += amount;
                entries.push({
                    date: order.createdAt,
                    particulars: `Order #${order.orderNumber} (${order.paymentMethod})`,
                    type: "CREDIT",
                    amount,
                    balance: runningBalance,
                });
            }
        }

        if (order.paymentStatus === "refunded" && (order.total || 0) > 0) {
            const refundAmt = order.total || 0;
            runningBalance -= refundAmt;
            entries.push({
                date: order.updatedAt || order.createdAt,
                particulars: `Refund for #${order.orderNumber} (${order.status})`,
                type: "DEBIT",
                amount: refundAmt,
                balance: runningBalance,
            });
        }
    }

    return {
        entries,
        closingBalance: runningBalance,
    };
};
