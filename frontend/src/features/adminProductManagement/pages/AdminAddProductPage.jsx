import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import api from '../../../services/api'
import AdminLayout from '../../../layouts/AdminLayout'
import ImageCropModal from '../../../components/common/ImageCropModal'
import './AdminAddProductPage.css'

//--------------------------------------------------------------------------------
// 1. Image Slotes

function getInitialImageSlots(editingProduct) {
    const existingKeys = editingProduct?.images || []
    const existingUrls = editingProduct?.signedImages || []
    const totalSlots = Math.max(3, Math.min(5, existingKeys.length))

    return Array.from({ length: totalSlots }, (unused, slotIndex) =>
        existingKeys[slotIndex]
            ? {
                  key: existingKeys[slotIndex],
                  file: null,
                  previewUrl: existingUrls[slotIndex] || ''
              }
            : null
    )
}

//---------------------------------------------------------------------------------
// 2. Variants

function getInitialVariants(editingProduct) {
    if (!editingProduct?.variants?.length) {
        return [
            {
                size: '50ml',
                originalPrice: '',
                offerPercent: '',
                price: '',
                stock: ''
            }
        ]
    }

    return editingProduct.variants.map((variant) => {
        const originalPrice = Number(
            variant.originalPrice ?? variant.price ?? 0
        )
        const salePrice = Number(variant.price ?? originalPrice)
        const offerPercent =
            originalPrice > salePrice && originalPrice > 0
                ? Math.round(
                      ((originalPrice - salePrice) / originalPrice) * 100
                  )
                : ''

        return {
            size: variant.size,
            originalPrice: originalPrice || '',
            offerPercent,
            price: salePrice || '',
            stock: variant.stock
        }
    })
}

//--------------------------------------------------------------------------------------------
// 3. Check Size for PRICE

function checkVariantPriceOrder(variantList) {
    const size30 = variantList.find((variant) => variant.size === '30ml')
    const size50 = variantList.find((variant) => variant.size === '50ml')
    const size100 = variantList.find((variant) => variant.size === '100ml')

    if (size30 && size50) {
        if (
            size30.originalPrice &&
            size50.originalPrice &&
            Number(size50.originalPrice) <= Number(size30.originalPrice)
        ) {
            return '50ml Regular Price must be greater than 30ml Regular Price.'
        }
        if (
            size30.price &&
            size50.price &&
            Number(size50.price) <= Number(size30.price)
        ) {
            return '50ml Sale Price must be greater than 30ml Sale Price.'
        }
    }
    if (size30 && size100) {
        if (
            size30.originalPrice &&
            size100.originalPrice &&
            Number(size100.originalPrice) <= Number(size30.originalPrice)
        ) {
            return '100ml Regular Price must be greater than 30ml Regular Price.'
        }
        if (
            size30.price &&
            size100.price &&
            Number(size100.price) <= Number(size30.price)
        ) {
            return '100ml Sale Price must be greater than 30ml Sale Price.'
        }
    }
    if (size50 && size100) {
        if (
            size50.originalPrice &&
            size100.originalPrice &&
            Number(size100.originalPrice) <= Number(size50.originalPrice)
        ) {
            return '100ml Regular Price must be greater than 50ml Regular Price.'
        }
        if (
            size50.price &&
            size100.price &&
            Number(size100.price) <= Number(size50.price)
        ) {
            return '100ml Sale Price must be greater than 50ml Sale Price.'
        }
    }
    return ''
}

//------------------------------------------------------------------------------------------------------------
// 4. Validation for Top, Heart, and Base notes

function validateNotes(value) {
    const trimmed = value?.trim() || ''
    if (trimmed && !/^[A-Za-z,\s]+$/.test(trimmed)) {
        return 'Notes should contain only letters and commas'
    }
    return true
}

//-----------------------------------------------------------------------------------------------
function AdminAddProductPage() {
    const navigate = useNavigate()
    const { productId } = useParams()
    const location = useLocation()
    const editingProduct = location.state?.product || null

    // Category & Subcategory States
    const [categories, setCategories] = useState([])
    const [subcategories, setSubcategories] = useState([])
    const [selectedCategoryId, setSelectedCategoryId] = useState(
        editingProduct?.subcategoryId?.categoryId?._id || ''
    )

    // Form, Variant & Image States
    const [serverError, setServerError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [imageError, setImageError] = useState('')
    const [variantError, setVariantError] = useState('')
    const [cropState, setCropState] = useState(null)
    const [imageSlots, setImageSlots] = useState(() =>
        getInitialImageSlots(editingProduct)
    )
    const [variants, setVariants] = useState(() =>
        getInitialVariants(editingProduct)
    )

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors }
    } = useForm({
        mode: 'onTouched',
        defaultValues: {
            name: editingProduct?.name || '',
            description: editingProduct?.description || '',
            subcategoryId: editingProduct?.subcategoryId?._id || '',
            fragranceFamily: editingProduct?.fragranceFamily || '',
            topNotes: editingProduct?.topNotes || '',
            heartNotes: editingProduct?.heartNotes || '',
            baseNotes: editingProduct?.baseNotes || '',
            longevity: editingProduct?.longevity || ''
        }
    })

    //--------------------------------------------------------------------------------------
    // Load Categories & Subcategories

    useEffect(() => {
        const loadCategories = async () => {
            try {
                const categoryResponse = await api.get('/admin/categories', {
                    params: { page: 1, limit: 50 }
                })
                const subcategoryResponse = await api.get(
                    '/admin/categories/subcategories',
                    { params: { page: 1, limit: 50 } }
                )
                setCategories(
                    (categoryResponse.data.categories || []).filter(
                        (category) => category.isActive
                    )
                )
                setSubcategories(
                    (subcategoryResponse.data.subcategories || []).filter(
                        (subcategory) => subcategory.isActive
                    )
                )
            } catch (error) {
                console.error('Failed to load categories:', error)
            }
        }
        loadCategories()
    }, [])

    //--------------------------------------------------------------------------------------
    // Restore subcategory dropdown value after Edit

    useEffect(() => {
        if (editingProduct?.subcategoryId?._id && subcategories.length > 0) {
            setValue('subcategoryId', editingProduct.subcategoryId._id)
        }
    }, [subcategories, editingProduct, setValue])

    const filteredSubcategories = subcategories.filter(
        (subcategory) =>
            (subcategory.categoryId?._id || subcategory.categoryId) ===
            selectedCategoryId
    )

    // -----------------------------------------------------------------------------
    //  Variant

    const blockInvalidNumberChars = (event) => {
        if (['-', '+', 'e', 'E'].includes(event.key)) {
            event.preventDefault()
        }
    }

    const handleVariantChange = (index, field, value) => {
        if (field === 'size') {
            const alreadyExists = variants.some(
                (item, itemIndex) => itemIndex !== index && item.size === value
            )
            if (alreadyExists) {
                setVariantError(`${value} size is already selected.`)
                return
            }
        }
        if (field !== 'size' && value !== '' && Number(value) < 0) return

        const nextVariants = variants.map((item, itemIndex) => {
            if (itemIndex !== index) return item
            const updated = { ...item, [field]: value }

            if (field === 'originalPrice') {
                const originalPrice = Number(value)
                const offerPercent = Number(updated.offerPercent)
                updated.price =
                    !value || originalPrice <= 0
                        ? ''
                        : offerPercent > 0 && offerPercent < 100
                          ? Math.round(originalPrice * (1 - offerPercent / 100))
                          : originalPrice
            } else if (field === 'offerPercent') {
                const originalPrice = Number(updated.originalPrice)
                const offerPercent =
                    value === '' ? 0 : Math.min(99, Math.max(0, Number(value)))
                updated.offerPercent = value === '' ? '' : offerPercent
                if (originalPrice > 0) {
                    updated.price =
                        offerPercent > 0
                            ? Math.round(
                                  originalPrice * (1 - offerPercent / 100)
                              )
                            : originalPrice
                }
            } else if (field === 'price') {
                const originalPrice = Number(updated.originalPrice)
                const salePrice = Number(value)
                updated.offerPercent =
                    originalPrice > 0 &&
                    salePrice > 0 &&
                    salePrice < originalPrice
                        ? Math.round(
                              ((originalPrice - salePrice) / originalPrice) *
                                  100
                          )
                        : ''
            }

            return updated
        })

        setVariants(nextVariants)
        setVariantError(checkVariantPriceOrder(nextVariants))
    }

    const addVariantRow = () => {
        const usedSizes = variants.map((variant) => variant.size)
        const nextSize = ['30ml', '50ml', '100ml'].find(
            (size) => !usedSizes.includes(size)
        )
        if (!nextSize) {
            setVariantError('All sizes (30ml, 50ml, 100ml) are already added.')
            return
        }
        setVariantError('')
        setVariants((previousVariants) => [
            ...previousVariants,
            {
                size: nextSize,
                originalPrice: '',
                offerPercent: '',
                price: '',
                stock: ''
            }
        ])
    }

    const removeVariantRow = (index) => {
        if (variants.length <= 1) return
        setVariants((previousVariants) =>
            previousVariants.filter((_, itemIndex) => itemIndex !== index)
        )
    }

    //-----------------------------------------------------------------------------
    // Image Upload & Crop

    const handleSlotFileSelect = (slotIndex, event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
        if (!allowedTypes.includes(file.type)) {
            setImageError('Only JPG, PNG, and WEBP image files are allowed')
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setImageError('Image size must be less than 5MB')
            return
        }

        setImageError('')
        const reader = new FileReader()
        reader.onload = () => {
            setCropState({ slotIndex, src: reader.result, name: file.name })
        }
        reader.readAsDataURL(file)
    }

    const handleCropComplete = (croppedFile) => {
        if (!cropState) return
        const previewUrl = URL.createObjectURL(croppedFile)
        setImageSlots((previousSlots) =>
            previousSlots.map((slot, slotIndex) =>
                slotIndex === cropState.slotIndex
                    ? { key: null, file: croppedFile, previewUrl }
                    : slot
            )
        )
        setCropState(null)
        setImageError('')
    }

    const handleRemoveSlot = (slotIndex) => {
        setImageSlots((previousSlots) =>
            previousSlots.map((slot, index) =>
                index === slotIndex ? null : slot
            )
        )
    }

    const handleAddImageSlot = () => {
        if (imageSlots.length >= 5) return
        setImageSlots((previousSlots) => [...previousSlots, null])
    }

    // ----------------------------------------------------------------------------------
    //  Form Submit

    const onSubmit = async (data) => {
        setServerError('')
        setImageError('')
        setVariantError('')

        // Validate unique sizes
        const sizes = variants.map((variant) => variant.size)
        if (new Set(sizes).size !== sizes.length) {
            setVariantError(
                'Each variant must have a different size (e.g., 30ml, 50ml, 100ml).'
            )
            return
        }

        // Validate prices & stock
        for (const variant of variants) {
            const originalPrice = Number(variant.originalPrice)
            const salePrice = Number(variant.price)

            if (!variant.originalPrice || originalPrice <= 0) {
                setVariantError(
                    `Please enter a valid Regular Price for ${variant.size}.`
                )
                return
            }
            if (!variant.price || salePrice <= 0) {
                setVariantError(
                    `Please enter a valid Sale Price for ${variant.size}.`
                )
                return
            }
            if (salePrice > originalPrice) {
                setVariantError(
                    `Sale Price cannot be higher than Regular Price for ${variant.size}.`
                )
                return
            }
            if (variant.stock === '' || Number(variant.stock) < 0) {
                setVariantError(
                    `Please enter a valid Stock quantity for ${variant.size}.`
                )
                return
            }
        }

        const priceOrderError = checkVariantPriceOrder(variants)
        if (priceOrderError) {
            setVariantError(priceOrderError)
            return
        }

        // Validate 3 images
        const filledCount = imageSlots.filter(Boolean).length
        if (filledCount < 3) {
            setImageError('Please upload all 3 product images.')
            return
        }

        // Build FormData
        const featuredVariant = variants[0]
        const featuredOriginal = Number(featuredVariant.originalPrice)
        const featuredSale = Number(featuredVariant.price)

        const formData = new FormData()
        formData.append('name', data.name.trim())
        formData.append('description', data.description.trim())
        formData.append('price', featuredOriginal)
        if (featuredSale < featuredOriginal) {
            formData.append('discountPrice', featuredSale)
        }
        formData.append('subcategoryId', data.subcategoryId)
        formData.append('fragranceFamily', data.fragranceFamily || '')
        formData.append('topNotes', data.topNotes?.trim() || '')
        formData.append('heartNotes', data.heartNotes?.trim() || '')
        formData.append('baseNotes', data.baseNotes?.trim() || '')
        formData.append('longevity', data.longevity || '')
        formData.append('variants', JSON.stringify(variants))

        if (productId) {
            const keptKeys = imageSlots
                .filter((slot) => slot?.key)
                .map((slot) => slot.key)
            formData.append('existingImages', JSON.stringify(keptKeys))
        }

        imageSlots.forEach((slot) => {
            if (slot?.file) {
                formData.append('images', slot.file)
            }
        })

        // Save to backend
        try {
            setIsSubmitting(true)
            if (productId) {
                await api.patch(`/admin/products/${productId}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
            } else {
                await api.post('/admin/products', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
            }
            navigate('/admin/products')
        } catch (error) {
            setServerError(
                error.response?.data?.message || 'Failed to save product.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <AdminLayout>
            <div className="admin-users-page">
                <div className="add-product-breadcrumb">
                    <Link to="/admin/products">Products</Link> &gt;{' '}
                    <Link to="/admin/products">All Products</Link> &gt;{' '}
                    <span>
                        {productId ? 'Edit Product' : 'Add New Product'}
                    </span>
                </div>

                <div className="admin-page-header">
                    <h1>{productId ? 'EDIT PRODUCT' : 'ADD PRODUCT'}</h1>
                    <p>
                        Craft a bespoke fragrance profile, define olfactive
                        pyramids, and assign boutique catalog tiers.
                    </p>
                </div>

                {serverError && (
                    <p className="admin-error-banner">{serverError}</p>
                )}

                <form onSubmit={handleSubmit(onSubmit)}>
                    {/* Product Details */}
                    <div className="stage-card">
                        <div className="stage-header">
                            <h2>Product Details</h2>
                            <span className="stage-badge">STAGE 01</span>
                        </div>

                        <div className="category-form-group">
                            <label>Product Name *</label>
                            <input
                                type="text"
                                maxLength={50}
                                placeholder="YUMERA FLORAL"
                                {...register('name', {
                                    // required: "Product name is required",
                                    validate: (value) => {
                                        const trimmed = value.trim()
                                        if (!trimmed)
                                            return 'Product name cannot be empty'
                                        if (trimmed.length < 3)
                                            return 'Name must be at least 3 characters'
                                        if (trimmed.length > 30)
                                            return 'Name cannot exceed 30 characters'
                                        if (!/^[A-Za-z\s]+$/.test(trimmed))
                                            return 'Name should contain only letters'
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

                        <div className="category-form-group">
                            <label>Product Description *</label>
                            <textarea
                                rows="4"
                                maxLength={500}
                                placeholder="Write a luxury fragrance description..."
                                {...register('description', {
                                    // required: "Description is required",
                                    validate: (value) => {
                                        const trimmed = value.trim()
                                        if (!trimmed)
                                            return 'Description cannot be empty'
                                        if (trimmed.length < 10)
                                            return 'Description must be at least 10 characters'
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

                        <div className="form-row-2">
                            <div className="category-form-group">
                                <label>Category *</label>
                                <select
                                    value={selectedCategoryId}
                                    onChange={(event) => {
                                        setSelectedCategoryId(
                                            event.target.value
                                        )
                                        setValue('subcategoryId', '')
                                    }}
                                >
                                    <option value="">Select Category</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category._id}
                                            value={category._id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="category-form-group">
                                <label>Subcategory / Fragrance Type *</label>
                                <select
                                    {...register('subcategoryId', {
                                        required: 'Subcategory is required'
                                    })}
                                >
                                    <option value="">Select Subcategory</option>
                                    {filteredSubcategories.map(
                                        (subcategory) => (
                                            <option
                                                key={subcategory._id}
                                                value={subcategory._id}
                                            >
                                                {subcategory.name}
                                            </option>
                                        )
                                    )}
                                </select>
                                {errors.subcategoryId && (
                                    <p className="error-message">
                                        {errors.subcategoryId.message}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Fragrance Information */}
                    <div className="stage-card">
                        <div className="stage-header">
                            <h2>Fragrance Information</h2>
                            <span className="stage-badge">STAGE 02</span>
                        </div>

                        <div className="form-row-2">
                            <div className="category-form-group">
                                <label>Fragrance Family</label>
                                <select {...register('fragranceFamily')}>
                                    <option value="">
                                        Select Fragrance Family
                                    </option>
                                    <option value="Floral">Floral</option>
                                    <option value="Woody">Woody</option>
                                    <option value="Oriental">Oriental</option>
                                    <option value="Fresh">Fresh</option>
                                    <option value="Citrus">Citrus</option>
                                    <option value="Spicy">Spicy</option>
                                </select>
                            </div>

                            <div className="category-form-group">
                                <label>Longevity</label>
                                <select {...register('longevity')}>
                                    <option value="">Select Longevity</option>
                                    <option value="4-6 Hours">4–6 Hours</option>
                                    <option value="6-8 Hours">6–8 Hours</option>
                                    <option value="8-12 Hours">
                                        8–12 Hours
                                    </option>
                                    <option value="12+ Hours">12+ Hours</option>
                                </select>
                            </div>
                        </div>

                        <div className="form-row-2">
                            <div className="category-form-group">
                                <label>Top Notes</label>
                                <input
                                    type="text"
                                    maxLength={120}
                                    placeholder="Calabrian Bergamot, Green Pear, Neroli"
                                    {...register('topNotes', {
                                        validate: validateNotes
                                    })}
                                />
                                {errors.topNotes && (
                                    <p className="error-message">
                                        {errors.topNotes.message}
                                    </p>
                                )}
                            </div>

                            <div className="category-form-group">
                                <label>Heart Notes</label>
                                <input
                                    type="text"
                                    maxLength={120}
                                    placeholder="Grasse Rose, French Jasmine, White Peony"
                                    {...register('heartNotes', {
                                        validate: validateNotes
                                    })}
                                />
                                {errors.heartNotes && (
                                    <p className="error-message">
                                        {errors.heartNotes.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="category-form-group">
                            <label>Base Notes</label>
                            <input
                                type="text"
                                maxLength={120}
                                placeholder="White Musk, Bourbon Vanilla, Mysore Sandalwood"
                                {...register('baseNotes', {
                                    validate: validateNotes
                                })}
                            />
                            {errors.baseNotes && (
                                <p className="error-message">
                                    {errors.baseNotes.message}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Product Variants */}
                    <div className="stage-card">
                        <div className="stage-header">
                            <h2>Product Variants</h2>
                            <span className="stage-badge">STAGE 03</span>
                        </div>
                        {variantError && (
                            <p className="error-message">{variantError}</p>
                        )}

                        <table className="variant-table">
                            <thead>
                                <tr>
                                    <th>Size</th>
                                    <th>Regular Price (₹)</th>
                                    <th>Offer (%)</th>
                                    <th>Sale Price (₹)</th>
                                    <th>Stock</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {variants.map((variant, index) => (
                                    <tr key={index}>
                                        <td>
                                            <select
                                                value={variant.size}
                                                onChange={(event) =>
                                                    handleVariantChange(
                                                        index,
                                                        'size',
                                                        event.target.value
                                                    )
                                                }
                                            >
                                                <option value="30ml">
                                                    30ml
                                                </option>
                                                <option value="50ml">
                                                    50ml
                                                </option>
                                                <option value="100ml">
                                                    100ml
                                                </option>
                                            </select>
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="2499"
                                                value={variant.originalPrice}
                                                onKeyDown={
                                                    blockInvalidNumberChars
                                                }
                                                onChange={(event) =>
                                                    handleVariantChange(
                                                        index,
                                                        'originalPrice',
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                min="0"
                                                max="99"
                                                placeholder="0 (No offer)"
                                                value={variant.offerPercent}
                                                onKeyDown={
                                                    blockInvalidNumberChars
                                                }
                                                onChange={(event) =>
                                                    handleVariantChange(
                                                        index,
                                                        'offerPercent',
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="2199"
                                                value={variant.price}
                                                onKeyDown={
                                                    blockInvalidNumberChars
                                                }
                                                onChange={(event) =>
                                                    handleVariantChange(
                                                        index,
                                                        'price',
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="24"
                                                value={variant.stock}
                                                onKeyDown={
                                                    blockInvalidNumberChars
                                                }
                                                onChange={(event) =>
                                                    handleVariantChange(
                                                        index,
                                                        'stock',
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="edit-btn"
                                                disabled={variants.length <= 1}
                                                onClick={() =>
                                                    removeVariantRow(index)
                                                }
                                            >
                                                🗑️
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <button
                            type="button"
                            className="add-variant-btn"
                            onClick={addVariantRow}
                        >
                            + ADD PRODUCT VARIANT
                        </button>
                    </div>

                    {/* Product Images Slotes */}
                    <div className="stage-card">
                        <div className="stage-header">
                            <h2>Product Images</h2>
                            <span className="stage-badge">STAGE 04</span>
                        </div>
                        <p className="stage-subtext">
                            Upload 3 to 5 product images (cropped to 800x800px).
                            First slot is the primary image.
                        </p>

                        <div className="image-slots-grid">
                            {imageSlots.map((slot, slotIndex) => {
                                const label =
                                    slotIndex === 0
                                        ? 'PRIMARY IMAGE'
                                        : `IMAGE ${slotIndex + 1}`
                                return (
                                    <div
                                        key={slotIndex}
                                        className={`image-slot-card ${slotIndex === 0 ? 'primary' : ''}`}
                                    >
                                        <span className="slot-label">
                                            {slotIndex === 0
                                                ? `• ${label}`
                                                : label}
                                        </span>

                                        {slot ? (
                                            <div className="slot-preview-box">
                                                <img
                                                    src={slot.previewUrl}
                                                    alt={label}
                                                    className="slot-preview-img"
                                                />
                                                <button
                                                    type="button"
                                                    className="slot-remove-btn"
                                                    onClick={() =>
                                                        handleRemoveSlot(
                                                            slotIndex
                                                        )
                                                    }
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ) : (
                                            <label className="slot-upload-box">
                                                <span className="slot-upload-icon">
                                                    ☁️
                                                </span>
                                                <strong>
                                                    {slotIndex === 0
                                                        ? 'Upload Main Image'
                                                        : 'Upload Image'}
                                                </strong>
                                                <small>
                                                    PNG, JPG, WEBP up to 5MB
                                                </small>
                                                <input
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    hidden
                                                    onChange={(event) =>
                                                        handleSlotFileSelect(
                                                            slotIndex,
                                                            event
                                                        )
                                                    }
                                                />
                                            </label>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                        {imageSlots.length < 5 && (
                            <button
                                type="button"
                                className="add-variant-btn"
                                style={{ marginTop: '14px' }}
                                onClick={handleAddImageSlot}
                            >
                                + Add Image ({imageSlots.length}/5)
                            </button>
                        )}
                        {imageError && (
                            <p className="error-message">{imageError}</p>
                        )}
                    </div>

                    <div className="save-product-footer">
                        <button
                            type="button"
                            className="edit-btn"
                            onClick={() => navigate('/admin/products')}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="category-add-btn"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'SAVING...' : 'SAVE ✓'}
                        </button>
                    </div>
                </form>
            </div>

            {cropState && (
                <ImageCropModal
                    imageSrc={cropState.src}
                    fileName={cropState.name}
                    onCropComplete={handleCropComplete}
                    onCancel={() => setCropState(null)}
                />
            )}
        </AdminLayout>
    )
}

export default AdminAddProductPage
