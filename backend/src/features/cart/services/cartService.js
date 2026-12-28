import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import CartItem from "../models/CartItem.js";
import Wishlist from "../models/Wishlist.js";
import Product from "../../product/models/Product.js";
import Variant from "../../product/models/Variant.js";
import { getProductImageUrlService } from "../../product/services/productS3Service.js";

const MAX_QTY_PER_ITEM = 10;
const MAX_CART_TOTAL_ITEMS = 10;

//-----------------------------
//Check cart exist and create
//-------------------------------
const getOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ userId });
    if (!cart) {
        cart = await Cart.create({ userId });
    }
    return cart;
};

//--------------------------------------------------------------
//Display CartItems

export const getCartService = async (userId) => {
    const cart = await getOrCreateCart(userId);

    const items = await CartItem.find({ cartId: cart._id })
        .populate({
            path: "productId",
            populate: {
                path: "subcategoryId",
                select: "name isActive categoryId",
                populate: { path: "categoryId", select: "name isActive" },
            },
        })
        .populate("variantId")
        .sort({ createdAt: -1 })
        .lean();

    // FormattedItem - Formate each Item using only the details we needed
    const formattedItems = await Promise.all(
        items.map(async (item) => {
            const product = item.productId;
            const variant = item.variantId;

            const isAvailable = Boolean(
                product &&
                product.isActive &&
                product.subcategoryId?.isActive &&
                product.subcategoryId?.categoryId?.isActive &&
                variant
            );

            const stock = variant?.stock ?? 0;
            const isOutOfStock = stock <= 0;
            const exceedsStock = item.quantity > stock;
            const unitPrice =
                variant?.price ?? product?.discountPrice ?? product?.price ?? 0;
            const originalPrice = variant?.originalPrice ?? product?.price ?? 0;

            const imageUrl = product?.images?.[0]
                ? await getProductImageUrlService(product.images[0])
                : "";

            return {
                _id: item._id,
                productId: product?._id || null,
                variantId: variant?._id || null,
                name: product?.name || "Unavailable Product",
                size: variant?.size || "",
                unitPrice,
                originalPrice,
                quantity: item.quantity,
                stock,
                imageUrl,
                isAvailable,
                isOutOfStock,
                exceedsStock,
                itemTotal:
                    isAvailable && !isOutOfStock
                        ? unitPrice * item.quantity
                        : 0,
            };
        })
    );

    const subtotal = formattedItems.reduce(
        (sum, item) => sum + item.itemTotal,
        0
    );
    const totalItems = formattedItems.filter((item) => item.isAvailable).length;
    //Checkout Eligibility
    const canCheckout =
        formattedItems.length > 0 &&
        formattedItems.every(
            (formattedItem) =>
                formattedItem.isAvailable &&
                !formattedItem.isOutOfStock &&
                !formattedItem.exceedsStock
        );

    return {
        items: formattedItems,
        subtotal,
        totalItems,
        canCheckout,
    };
};

//------------------------
//Add Product to Cart
//------------------------
export const addToCartService = async (
    userId,
    productId,
    variantId,
    quantity = 1
) => {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new Error("Invalid product");
    }

    //Quantity per Item
    const qty = Math.max(1, Number(quantity) || 1);
    if (qty > MAX_QTY_PER_ITEM) {
        throw new Error(`Maximum ${MAX_QTY_PER_ITEM} units allowed per item`);
    }

    //populate : To check whether the subcategory and category are active.
    const product = await Product.findOne({ _id: productId, isActive: true })
        .populate({
            path: "subcategoryId",
            select: "isActive categoryId",
            populate: { path: "categoryId", select: "isActive" },
        })
        .lean();

    //Checking product availability
    if (
        !product ||
        !product.subcategoryId?.isActive ||
        !product.subcategoryId?.categoryId?.isActive
    ) {
        throw new Error("This product is currently unavailable");
    }

    //Find the Product Variant
    let variant;
    if (variantId && mongoose.Types.ObjectId.isValid(variantId)) {
        variant = await Variant.findOne({ _id: variantId, productId }).lean();
    } else {
        variant =
            (await Variant.findOne({ productId, stock: { $gt: 0 } }).lean()) ||
            (await Variant.findOne({ productId }).lean());
    }

    if (!variant) {
        throw new Error("Product variant not found");
    }

    if (variant.stock <= 0) {
        throw new Error("Selected variant is out of stock");
    }
    //----------------------------------------------
    //call funtion to Check cart exist and create
    const cart = await getOrCreateCart(userId);

    const existingItem = await CartItem.findOne({
        cartId: cart._id,
        productId,
        variantId: variant._id,
    });

    if (existingItem) {
        const newQty = existingItem.quantity + qty;
        if (newQty > variant.stock) {
            throw new Error(`Only ${variant.stock} units available in stock`);
        }
        if (newQty > MAX_QTY_PER_ITEM) {
            throw new Error(
                `Maximum ${MAX_QTY_PER_ITEM} units allowed per item`
            );
        }
        existingItem.quantity = newQty;
        await existingItem.save();
    } else {
        const distinctItemsCount = await CartItem.countDocuments({
            cartId: cart._id,
        });
        if (distinctItemsCount >= MAX_CART_TOTAL_ITEMS) {
            throw new Error(
                `Maximum ${MAX_CART_TOTAL_ITEMS} different products allowed in cart`
            );
        }
        if (qty > variant.stock) {
            throw new Error(`Only ${variant.stock} units available in stock`);
        }
        await CartItem.create({
            cartId: cart._id,
            productId,
            variantId: variant._id,
            quantity: qty,
        });
    }

    await Wishlist.deleteOne({ userId, productId, variantId: variant._id });

    return await getCartService(userId);
};

//--------------------------------------------------------------------
export const updateCartItemQtyService = async (
    userId,
    cartItemId,
    quantity
) => {
    if (!mongoose.Types.ObjectId.isValid(cartItemId)) {
        throw new Error("Invalid cart item");
    }

    const qty = Number(quantity);
    if (!qty || qty < 1) {
        throw new Error("Quantity must be at least 1");
    }
    if (qty > MAX_QTY_PER_ITEM) {
        throw new Error(`Maximum ${MAX_QTY_PER_ITEM} units allowed per item`);
    }

    const cart = await getOrCreateCart(userId);
    const item = await CartItem.findOne({ _id: cartItemId, cartId: cart._id });
    if (!item) {
        throw new Error("Cart item not found");
    }

    const variant = await Variant.findById(item.variantId).lean();
    if (!variant || variant.stock <= 0) {
        throw new Error("This item is out of stock");
    }
    if (qty > variant.stock) {
        throw new Error(`Only ${variant.stock} units available in stock`);
    }

    item.quantity = qty;
    await item.save();

    return await getCartService(userId);
};

export const removeCartItemService = async (userId, cartItemId) => {
    if (!mongoose.Types.ObjectId.isValid(cartItemId)) {
        throw new Error("Invalid cart item");
    }

    const cart = await getOrCreateCart(userId);
    await CartItem.deleteOne({ _id: cartItemId, cartId: cart._id });

    return await getCartService(userId);
};
