import Order from "../../order/models/Order.js";
import OrderItem from "../../order/models/OrderItem.js";

// Helper to get start and end dates based on filterType
export const getReportDateRange = (
    filterType = "daily",
    startDate,
    endDate
) => {
    const now = new Date();
    let start = new Date(now);
    let end = new Date(now);

    if (filterType === "daily") {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
    } else if (filterType === "weekly") {
        start.setDate(now.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
    } else if (filterType === "yearly") {
        start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
        end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    } else if (filterType === "custom") {
        if (!startDate || !endDate) {
            throw new Error("Please select both start date and end date");
        }
        start = new Date(startDate);
        end = new Date(endDate);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            throw new Error("Invalid date format");
        }
        if (start > end) {
            throw new Error("Start date cannot be after end date");
        }

        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
    } else {
        throw new Error(
            "Invalid filter type. Use daily, weekly, yearly, or custom"
        );
    }

    return { start, end };
};

// Fetch filtered orders and calculate overall sales totals
export const getSalesReportService = async ({
    filterType = "daily",
    startDate,
    endDate,
    search = "",
}) => {
    const { start, end } = getReportDateRange(filterType, startDate, endDate);

    const rawOrders = await Order.find({
        createdAt: { $gte: start, $lte: end },
        status: { $nin: ["cancelled", "refunded", "returned"] },
    })
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .lean();

    // Attach product names from OrderItem to each order
    const orderIds = rawOrders.map((o) => o._id);
    const allItems = await OrderItem.find({
        orderId: { $in: orderIds },
    }).lean();

    const productsByOrder = {};
    for (const item of allItems) {
        const key = String(item.orderId);
        if (!productsByOrder[key]) productsByOrder[key] = [];
        productsByOrder[key].push(`${item.name} (x${item.quantity})`);
    }

    let orders = rawOrders.map((order) => ({
        ...order,
        productNames:
            (productsByOrder[String(order._id)] || []).join(", ") || "-",
    }));

    // Search by Order ID, Customer Name, or Product Name
    const cleanSearch = String(search || "")
        .trim()
        .toLowerCase();
    if (cleanSearch) {
        orders = orders.filter((order) => {
            const matchOrder = (order.orderNumber || "")
                .toLowerCase()
                .includes(cleanSearch);
            const matchCustomer = (order.userId?.name || "")
                .toLowerCase()
                .includes(cleanSearch);
            const matchProduct = (order.productNames || "")
                .toLowerCase()
                .includes(cleanSearch);
            return matchOrder || matchCustomer || matchProduct;
        });
    }

    let totalOrderAmount = 0;
    let totalOfferDiscount = 0;
    let totalCouponDiscount = 0;

    for (const order of orders) {
        totalOrderAmount += order.total || 0;
        totalOfferDiscount += order.discount || 0;
        totalCouponDiscount += order.couponDiscount || 0;
    }

    return {
        filterType,
        startDate: start,
        endDate: end,
        summary: {
            totalSalesCount: orders.length,
            totalOrderAmount,
            totalOfferDiscount,
            totalCouponDiscount,
            totalDiscount: totalOfferDiscount + totalCouponDiscount,
        },
        orders,
    };
};
