import React, { useEffect, useState } from 'react'
import {
  FiGrid,
  FiBell,
  FiImage,
  FiEdit3,
  FiClock,
  FiPackage,
  FiLogOut,
  FiExternalLink,
  FiPlus,
  FiRefreshCw
} from 'react-icons/fi'
import { adminService } from '../services/adminService'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'


// Invoice preview uses the paid order total. GST is displayed as included,
// not added a second time. Confirm the applicable GST rate with your accountant.
const INVOICE_GST_RATE = 0.03
const invoiceMoney = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(value || 0))
const invoiceEscape = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]))

function printOrderInvoice(order) {
  if (!order || !Array.isArray(order.items) || !order.items.length) {
    window.alert('This order has no invoice items.')
    return
  }
  const shipping = Number(order.shippingFee || 0)
  const total = Number(order.total)
  if (!Number.isFinite(total) || total < 0 || !Number.isFinite(shipping) || shipping < 0 || shipping > total) {
    window.alert('Order totals are invalid. Please verify the order before generating an invoice.')
    return
  }
  const lines = order.items.map(item => ({
    name: String(item.name || item.product?.name || 'Product'),
    hsn: String(item.hsnCode || item.hsn || item.product?.hsnCode || '—'),
    qty: Number(item.quantity || 0),
    unit: Number(item.price || 0)
  }))
  if (lines.some(item => !Number.isFinite(item.qty) || item.qty <= 0 || !Number.isFinite(item.unit) || item.unit < 0)) {
    window.alert('Invalid order item prices or quantities.')
    return
  }
  const grossItems = lines.reduce((sum, item) => sum + item.qty * item.unit, 0)
  const taxableInclusive = total - shipping
  if (grossItems <= 0 && taxableInclusive > 0) {
    window.alert('Order line prices are missing. Invoice cannot be calculated safely.')
    return
  }
  const address = order.shippingAddress || {}
  const customerState = String(address.state || '').trim().toLowerCase()
  const interstate = customerState && !['uttar pradesh', 'up', 'u.p.'].includes(customerState)
  const invoiceNo = String(order.invoiceNumber || `UV-${String(order._id || order.orderNumber || '').slice(-10).toUpperCase()}`)
  const date = new Date(order.createdAt || Date.now())
  const displayDate = Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  // Allocate post-discount item total proportionally so line GST reconciles to the paid total.
  const itemRows = lines.map((item, index) => {
    const inclusive = index === lines.length - 1 ? taxableInclusive - lines.slice(0, -1).reduce((sum, previous) => sum + (grossItems ? taxableInclusive * previous.qty * previous.unit / grossItems : 0), 0) : (grossItems ? taxableInclusive * item.qty * item.unit / grossItems : 0)
    const base = inclusive / (1 + INVOICE_GST_RATE)
    const gst = inclusive - base
    return { ...item, inclusive, base, gst }
  })
  const gstTotal = taxableInclusive - taxableInclusive / (1 + INVOICE_GST_RATE)
  const discount = Number(order.discountAmount ?? order.discount ?? Math.max(0, grossItems - taxableInclusive))
  const safe = invoiceEscape
  const rows = itemRows.map((item, index) => `<tr><td>${index + 1}</td><td>${safe(item.name)}</td><td>${safe(item.hsn)}</td><td>${item.qty}</td><td>${invoiceMoney(item.base / item.qty)}</td><td>3%</td><td>${invoiceMoney(item.gst)}</td><td>${invoiceMoney(item.inclusive)}</td></tr>`).join('')
  const addressText = [address.address || address.street, address.address2, address.city, address.state, address.pin || address.pincode, address.country || 'India'].filter(Boolean).map(safe).join(', ')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${safe(invoiceNo)}</title><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#203128;margin:0;background:#fff}.sheet{max-width:800px;margin:auto}.head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #173a29;padding-bottom:16px}.brand{font:32px Georgia,serif;letter-spacing:4px;color:#173a29}.sub{font-size:9px;letter-spacing:2px;color:#987442}.heading{text-align:right}h2{font-size:20px;margin:0 0 8px}.panel{border:1px solid #e7ded0;background:#fbf8f3;padding:14px;border-radius:5px;margin-top:14px}.label{font-size:10px;font-weight:bold;letter-spacing:1px;color:#9b703a;text-transform:uppercase;margin-bottom:8px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}p{margin:4px 0;line-height:1.5}table{width:100%;border-collapse:collapse;margin-top:18px;font-size:11px}th{background:#f3eee7;text-align:left;color:#173a29}td,th{border:1px solid #e6ded2;padding:9px 7px}td:nth-child(1),td:nth-child(4),td:nth-child(6){text-align:center}td:nth-child(5),td:nth-child(7),td:nth-child(8){text-align:right}.totals{margin:18px 0 0 auto;max-width:330px}.total-row{display:flex;justify-content:space-between;padding:6px 0}.grand{border-top:2px solid #173a29;font-weight:bold;font-size:15px;padding-top:12px}.foot{border-top:1px solid #e7ded0;margin-top:35px;padding-top:12px;text-align:center;color:#777}.actions{margin:16px auto;text-align:center}.actions button{padding:10px 20px;background:#173a29;color:white;border:0;border-radius:5px;cursor:pointer}@media print{.actions{display:none}.sheet{max-width:none}}
  </style></head><body><div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div><div class="sheet"><div class="head"><div><div class="brand">UV ENTERPRISES</div><div class="sub">TAX INVOICE</div></div><div class="heading"><h2>ORDER INVOICE</h2><p><b>Invoice No:</b> ${safe(invoiceNo)}</p><p><b>Order No:</b> ${safe(order.orderNumber || order._id || '—')}</p><p><b>Date:</b> ${safe(displayDate)}</p></div></div>
  <div class="panel"><div class="label">Sold by / Dispatched from</div><p><b>UV ENTERPRISES</b></p><p>H. No. 10, Gali No. 2, Sankarpuri, Pratap Vihar, Ghaziabad, Uttar Pradesh - 201009</p><p><b>GSTIN:</b> 09AAJFU6094R1Z0</p></div>
  <div class="panel"><div class="label">Bill to / Ship to</div><p><b>${safe(address.name || order.user?.name || 'Customer')}</b></p><p>${safe(address.email || order.user?.email || '')}</p><p>${safe(address.phone || '')}</p><p>${addressText}</p><p><b>Payment:</b> ${safe(order.paymentProvider || order.paymentMethod || '—')}</p></div>
  <table><thead><tr><th>#</th><th>Product</th><th>HSN</th><th>Qty</th><th>Unit price (excl. GST)</th><th>GST</th><th>GST amount</th><th>Total (incl. GST)</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="totals"><div class="total-row"><span>Item total before discount</span><b>${invoiceMoney(grossItems)}</b></div><div class="total-row"><span>Discount</span><b>${invoiceMoney(discount)}</b></div><div class="total-row"><span>Taxable value (included in items)</span><b>${invoiceMoney(taxableInclusive - gstTotal)}</b></div>${interstate ? `<div class="total-row"><span>IGST (3%, included)</span><b>${invoiceMoney(gstTotal)}</b></div>` : `<div class="total-row"><span>CGST (1.5%, included)</span><b>${invoiceMoney(gstTotal / 2)}</b></div><div class="total-row"><span>SGST (1.5%, included)</span><b>${invoiceMoney(gstTotal / 2)}</b></div>`}<div class="total-row"><span>Shipping</span><b>${invoiceMoney(shipping)}</b></div><div class="total-row grand"><span>Grand Total</span><span>${invoiceMoney(total)}</span></div></div>
  <div class="foot"><b>Thank you for shopping with us.</b><p>GST shown is included in the amount paid. This document uses the configured 3% rate.</p></div></div></body></html>`
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    window.alert('Please allow pop-ups to open the invoice.')
    return
  }
  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
}

export default function Admin() {
  const [activeSection, setActiveSection] = useState('dashboard')

  const { user, logout } = useAuth()

  // =========================
  // Dashboard State
  // =========================
  const [dashboard, setDashboard] = useState(null)

  // =========================
  // Product State
  // =========================
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)

  // =========================
  // Order State
  // =========================
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [courierName, setCourierName] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')

  // =========================
  // General State
  // =========================
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // =========================
  // Announcement Bar State
  // =========================
  const [announcementText, setAnnouncementText] = useState('')
  const [announcementEnabled, setAnnouncementEnabled] = useState(true)
  const [loadingAnnouncement, setLoadingAnnouncement] = useState(false)
  const [savingAnnouncement, setSavingAnnouncement] = useState(false)

  // =========================
  // Promotional Banner State
  // =========================
  const emptyPromotionalBanner = {
    eyebrow: '',
    title: '',
    body: '',
    image: '',
    buttonText: '',
    link: '',
    enabled: false
  }
  const [promotionalBanner, setPromotionalBanner] = useState(emptyPromotionalBanner)
  const [loadingPromotionalBanner, setLoadingPromotionalBanner] = useState(false)
  const [savingPromotionalBanner, setSavingPromotionalBanner] = useState(false)

  // =========================
  // Hero Slides State
  // =========================
  const [heroSlides, setHeroSlides] = useState([])
  const [loadingHeroSlides, setLoadingHeroSlides] = useState(false)
  const [savingHeroSlides, setSavingHeroSlides] = useState(false)

  // =========================
  // Category Showcase State
  // =========================
  const defaultCategoryShowcase = [
    { title: 'Necklaces', subtitle: 'Timeless pieces for every occasion.', image: '', alt: 'Necklaces', enabled: true },
    { title: 'Earrings', subtitle: 'Everyday elegance, beautifully crafted.', image: '', alt: 'Earrings', enabled: true },
    { title: 'Bangles', subtitle: 'Classic shine for every celebration.', image: '', alt: 'Bangles', enabled: true },
    { title: 'Mangalsutras', subtitle: 'Tradition with a modern touch.', image: '', alt: 'Mangalsutras', enabled: true },
    { title: 'Rings', subtitle: 'Little details that make a statement.', image: '', alt: 'Rings', enabled: true },
    { title: 'Bracelets', subtitle: 'Effortless accents for your look.', image: '', alt: 'Bracelets', enabled: true }
  ]
  const [categoryShowcase, setCategoryShowcase] = useState(defaultCategoryShowcase)
  const [loadingCategoryShowcase, setLoadingCategoryShowcase] = useState(false)
  const [savingCategoryShowcase, setSavingCategoryShowcase] = useState(false)

  // =========================
  // Brand Story + Shop by Space Images
  // =========================
  const defaultSectionImages = {
    brandStory: '',
    spaces: {
      'Necklaces': '',
      'Earrings': '',
      'Bangles': '',
      'Mangalsutras': '',
      'Rings': '',
      'Bracelets': ''
    }
  }
  const [sectionImages, setSectionImages] = useState(defaultSectionImages)
  const [loadingSectionImages, setLoadingSectionImages] = useState(false)
  const [savingSectionImages, setSavingSectionImages] = useState(false)

  // =========================
  // Blog Management State
  // =========================
  const emptyBlog = {
    title: '',
    slug: '',
    coverImage: '',
    category: 'Jewellery Guide',
    excerpt: '',
    content: '',
    author: 'Noorika Jewels Editorial',
    publishDate: new Date().toISOString().slice(0, 10),
    isPublished: false
  }

  const [blogs, setBlogs] = useState([])
  const [loadingBlogs, setLoadingBlogs] = useState(false)
  const [savingBlog, setSavingBlog] = useState(false)
  const [blogForm, setBlogForm] = useState(emptyBlog)
  const [editingBlogId, setEditingBlogId] = useState(null)
  const [showBlogForm, setShowBlogForm] = useState(false)
  const [previewBlog, setPreviewBlog] = useState(null)

  // =========================
  // Product Form State
  // =========================
  const emptyProduct = {
    name: '',
    slug: '',
    description: '',
    category: '',
    mrp: '',
    price: '',
    stock: '',
    shipping: { weight: '', length: '', breadth: '', height: '' },
    images: [''],
    productDetails: '',
    shippingPayment: '',
    returnExchange: ''
  }

  const [form, setForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  // =========================
  // Load Dashboard
  // =========================
  useEffect(() => {
    if (user?.role !== 'admin') return

    loadDashboard()
    loadProducts()
    loadOrders()
    loadAnnouncement()
    loadPromotionalBanner()
    loadHeroSlides()
    loadCategoryShowcase()
    loadSectionImages()
    loadBlogs()
  }, [user])

  // =========================
  // Category Showcase API
  // =========================
  const loadCategoryShowcase = async () => {
    try {
      setLoadingCategoryShowcase(true)
      const result = await apiRequest('/cms/category-showcase')
      const items = result?.data?.cards || result?.cards || result?.data?.items || result?.items || result?.data?.slides || result?.slides || []
      if (Array.isArray(items) && items.length) {
        setCategoryShowcase(defaultCategoryShowcase.map((item, index) => {
          const saved = items.find(entry => String(entry?.title || '').toLowerCase() === item.title.toLowerCase()) || items[index] || {}
          return { ...item, ...saved, title: item.title, subtitle: saved.subtitle || item.subtitle, image: String(saved.image || saved.imageUrl || saved.url || '').trim(), alt: saved.alt || item.title, enabled: saved.enabled !== false }
        }))
      } else {
        setCategoryShowcase(defaultCategoryShowcase)
      }
    } catch (err) {
      setError(err.message || 'Unable to load Category Showcase')
    } finally {
      setLoadingCategoryShowcase(false)
    }
  }

  const handleSaveCategoryShowcase = async () => {
    const cleanedItems = categoryShowcase.map(item => ({
      title: item.title,
      subtitle: item.subtitle,
      image: String(item.image || '').trim(),
      alt: String(item.alt || item.title).trim(),
      enabled: item.enabled !== false
    }))
    const missing = cleanedItems.find(item => !item.image)
    if (missing) {
      setError(`Please add an image URL for ${missing.title}.`)
      return
    }
    try {
      setSavingCategoryShowcase(true)
      setError('')
      const result = await apiRequest('/cms/category-showcase', {
        method: 'PUT',
        body: JSON.stringify({ cards: cleanedItems })
      })
      const saved = result?.data?.cards || result?.cards || result?.data?.items || result?.items || cleanedItems
      setCategoryShowcase(Array.isArray(saved) ? saved : cleanedItems)
      setMessage('Category Showcase saved successfully.')
    } catch (err) {
      setError(err.message || 'Unable to save Category Showcase. Confirm the backend endpoint is implemented.')
    } finally {
      setSavingCategoryShowcase(false)
    }
  }

  // =========================
  // Dashboard API
  // =========================
  const loadDashboard = async () => {
    try {
      setError('')

      const result = await adminService.dashboard()

      setDashboard(result.data)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard')
    }
  }

  // =========================
  // Announcement API
  // =========================
  const loadAnnouncement = async () => {
    try {
      setLoadingAnnouncement(true)
      const result = await apiRequest('/cms/announcement')
      const data = result?.data || result?.announcement || result || {}

      setAnnouncementText(data?.text || data?.message || '')
      setAnnouncementEnabled(
        data?.enabled !== undefined ? Boolean(data.enabled) : true
      )
    } catch (err) {
      setError(err.message || 'Unable to load announcement')
    } finally {
      setLoadingAnnouncement(false)
    }
  }

  const handleSaveAnnouncement = async e => {
    e.preventDefault()

    const text = announcementText.trim()

    if (!text) {
      setError('Announcement message is required.')
      return
    }

    try {
      setSavingAnnouncement(true)
      setError('')
      setMessage('')

      const result = await apiRequest('/cms/announcement', {
        method: 'PUT',
        body: JSON.stringify({
          text,
          enabled: announcementEnabled
        })
      })

      const data = result?.data || result?.announcement || result || {}

      setAnnouncementText(data?.text || data?.message || text)
      setAnnouncementEnabled(
        data?.enabled !== undefined
          ? Boolean(data.enabled)
          : announcementEnabled
      )

      setMessage('Announcement bar updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update announcement')
    } finally {
      setSavingAnnouncement(false)
    }
  }

  // =========================
  // Promotional Banner API
  // =========================
  const loadPromotionalBanner = async () => {
    try {
      setLoadingPromotionalBanner(true)
      const result = await apiRequest('/cms/promotional-banner/admin')
      const data = result?.data || result?.banner || result || {}

      setPromotionalBanner({
        ...emptyPromotionalBanner,
        ...data,
        eyebrow: data?.eyebrow || '',
        title: data?.title || '',
        body: data?.body || '',
        image: data?.image || '',
        buttonText: data?.buttonText || '',
        link: data?.link || '',
        enabled: Boolean(data?.enabled)
      })
    } catch (err) {
      setError(err.message || 'Unable to load Promotional Banner')
    } finally {
      setLoadingPromotionalBanner(false)
    }
  }

  const handlePromotionalBannerChange = (field, value) => {
    setPromotionalBanner(prev => ({ ...prev, [field]: value }))
  }

  const handleSavePromotionalBanner = async e => {
    e.preventDefault()

    const payload = {
      eyebrow: promotionalBanner.eyebrow.trim(),
      title: promotionalBanner.title.trim(),
      body: promotionalBanner.body.trim(),
      image: promotionalBanner.image.trim(),
      buttonText: promotionalBanner.buttonText.trim(),
      link: promotionalBanner.link.trim(),
      enabled: promotionalBanner.enabled
    }

    if (payload.enabled && !payload.image) {
      setError('Please add a background image URL before enabling the banner.')
      return
    }

    try {
      setSavingPromotionalBanner(true)
      setError('')
      setMessage('')

      const result = await apiRequest('/cms/promotional-banner', {
        method: 'PUT',
        body: JSON.stringify(payload)
      })

      const data = result?.data || result?.banner || result || payload
      setPromotionalBanner({
        ...emptyPromotionalBanner,
        ...data,
        enabled: Boolean(data?.enabled)
      })
      setMessage('Promotional Banner updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update Promotional Banner.')
    } finally {
      setSavingPromotionalBanner(false)
    }
  }

  // =========================
  // Hero Slides API
  // =========================

  // Automatically detect whether the URL is an image or video.
  // Existing image URLs continue to work normally.
  const getHeroMediaType = url => {
    const value = String(url || '').trim()

    return /\.(mp4|webm|ogg|mov)(?:[?#].*)?$/i.test(value)
      ? 'video'
      : 'image'
  }

  const loadHeroSlides = async () => {
    try {
      setLoadingHeroSlides(true)

      const result = await apiRequest('/cms/hero/admin')
      const data =
        result?.data?.slides ||
        result?.slides ||
        result?.data ||
        []

      const loadedSlides = Array.isArray(data) ? data : []
      const categoryDefaults = [
        { category: 'Necklaces', alt: 'Necklaces' },
        { category: 'Earrings', alt: 'Earrings' },
        { category: 'Bangles', alt: 'Bangles' }
      ]
      const normalizedSlides = categoryDefaults.map((category, index) => {
        const slide = loadedSlides[index] || {}
        const image = slide?.image || slide?.imageUrl || ''
        return {
          image,
          mediaType: slide?.mediaType === 'video' ? 'video' : getHeroMediaType(image),
          alt: slide?.alt || slide?.title || category.alt,
          enabled: slide?.enabled !== undefined ? Boolean(slide.enabled) : true
        }
      })
      setHeroSlides(normalizedSlides)
    } catch (err) {
      setError(err.message || 'Unable to load hero slides')
    } finally {
      setLoadingHeroSlides(false)
    }
  }

  const addHeroSlide = () => {
    setHeroSlides(prev => [
      ...prev,
      {
        image: '',
        mediaType: 'image',
        alt: `Hero slide ${prev.length + 1}`,
        enabled: true
      }
    ])
  }

  const updateHeroSlide = (index, field, value) => {
    setHeroSlides(prev =>
      prev.map((slide, slideIndex) => {
        if (slideIndex !== index) return slide

        if (field === 'image') {
          return {
            ...slide,
            image: value,
            mediaType: getHeroMediaType(value)
          }
        }

        return {
          ...slide,
          [field]: value
        }
      })
    )
  }

  const removeHeroSlide = index => {
    setHeroSlides(prev =>
      prev.filter((_, slideIndex) => slideIndex !== index)
    )
  }

  const moveHeroSlide = (index, direction) => {
    setHeroSlides(prev => {
      const targetIndex = index + direction

      if (
        targetIndex < 0 ||
        targetIndex >= prev.length
      ) {
        return prev
      }

      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)

      return next
    })
  }

  const handleSaveHeroSlides = async () => {
    const categoryDefaults = [
        { category: 'Necklaces', alt: 'Necklaces' },
        { category: 'Earrings', alt: 'Earrings' },
        { category: 'Bangles', alt: 'Bangles' }
      ]
    const cleanedSlides = categoryDefaults.map((category, index) => {
      const slide = heroSlides[index] || {}
      const image = String(slide.image || '').trim()
      return {
        image,
        mediaType: slide.mediaType === 'video' ? 'video' : getHeroMediaType(image),
        alt: String(slide.alt || category.alt).trim(),
        enabled: Boolean(slide.enabled)
      }
    })

    const missingCategory = categoryDefaults.find((category, index) => !cleanedSlides[index].image)
    if (missingCategory) {
      setError(`Please add a media URL for the ${missingCategory.category} slide.`)
      return
    }

    try {
      setSavingHeroSlides(true)
      setError('')
      setMessage('')

      const result = await apiRequest('/cms/hero', {
        method: 'PUT',
        body: JSON.stringify({
          slides: cleanedSlides
        })
      })

      const data =
        result?.data?.slides ||
        result?.slides ||
        result?.data ||
        cleanedSlides

      const savedSlides = Array.isArray(data) ? data : cleanedSlides
      setHeroSlides([
        { category: 'Necklaces', alt: 'Necklaces' },
        { category: 'Earrings', alt: 'Earrings' },
        { category: 'Bangles', alt: 'Bangles' }
      ].map((category, index) => {
        const slide = savedSlides[index] || cleanedSlides[index] || {}
        const image = slide?.image || slide?.imageUrl || ''
        return {
          image,
          mediaType: slide?.mediaType === 'video' ? 'video' : getHeroMediaType(image),
          alt: slide?.alt || slide?.title || category.alt,
          enabled: slide?.enabled !== undefined ? Boolean(slide.enabled) : true
        }
      }))

      setMessage('Hero media updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update hero images')
    } finally {
      setSavingHeroSlides(false)
    }
  }

  // =========================
  // Brand Story + Shop by Space Images API
  // =========================
  const loadSectionImages = async () => {
    try {
      setLoadingSectionImages(true)
      const result = await apiRequest('/cms/section-images')
      const data = result?.data || result?.sectionImages || result || {}
      const rawSpaces = data?.spaces || data?.shopBySpace || {}
      const spaces = Array.isArray(rawSpaces)
        ? rawSpaces.reduce((acc, item) => {
            if (item?.name) acc[item.name] = item.image || item.imageUrl || ''
            return acc
          }, {})
        : rawSpaces

      setSectionImages({
        brandStory: data?.brandStory || data?.brandStoryImage || '',
        spaces: {
          ...defaultSectionImages.spaces,
          ...(spaces && typeof spaces === 'object' ? spaces : {})
        }
      })
    } catch (err) {
      // A missing CMS endpoint should not block the rest of the admin panel.
      console.warn('Unable to load section images:', err.message)
    } finally {
      setLoadingSectionImages(false)
    }
  }

  const handleSectionImageChange = (field, value, spaceName = '') => {
    setSectionImages(prev => field === 'brandStory'
      ? { ...prev, brandStory: value }
      : { ...prev, spaces: { ...prev.spaces, [spaceName]: value } }
    )
  }

  const handleSaveSectionImages = async e => {
    e.preventDefault()
    try {
      setSavingSectionImages(true)
      setError('')
      setMessage('')
      const payload = {
        brandStory: sectionImages.brandStory.trim(),
        spaces: Object.fromEntries(
          Object.entries(sectionImages.spaces).map(([name, image]) => [name, String(image || '').trim()])
        )
      }
      const result = await apiRequest('/cms/section-images', {
        method: 'PUT',
        body: JSON.stringify(payload)
      })
      const data = result?.data || result?.sectionImages || result || payload
      const savedSpaces = data?.spaces || data?.shopBySpace || payload.spaces
      setSectionImages({
        brandStory: data?.brandStory || data?.brandStoryImage || payload.brandStory,
        spaces: Array.isArray(savedSpaces)
          ? savedSpaces.reduce((acc, item) => {
              if (item?.name) acc[item.name] = item.image || item.imageUrl || ''
              return acc
            }, { ...defaultSectionImages.spaces })
          : { ...defaultSectionImages.spaces, ...(savedSpaces || {}) }
      })
      setMessage('Brand Story and Shop by Space images updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to save section images. Confirm the backend /cms/section-images endpoint is implemented.')
    } finally {
      setSavingSectionImages(false)
    }
  }

  // =========================
  // Blog API
  // =========================
  const loadBlogs = async () => {
    try {
      setLoadingBlogs(true)
      const result = await apiRequest('/blogs/admin')
      const data = result?.data?.blogs || result?.blogs || result?.data || []
      setBlogs(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load blogs')
    } finally {
      setLoadingBlogs(false)
    }
  }

  const handleBlogChange = e => {
    const { name, value, type, checked } = e.target
    setBlogForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const makeBlogSlug = value =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

  const handleBlogTitleChange = e => {
    const value = e.target.value
    setBlogForm(prev => ({
      ...prev,
      title: value,
      ...(editingBlogId || prev.slug ? {} : { slug: makeBlogSlug(value) })
    }))
  }

  const handleAddBlog = () => {
    setEditingBlogId(null)
    setBlogForm({
      ...emptyBlog,
      publishDate: new Date().toISOString().slice(0, 10)
    })
    setPreviewBlog(null)
    setError('')
    setMessage('')
    setShowBlogForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleEditBlog = blog => {
    setEditingBlogId(blog._id)
    setBlogForm({
      title: blog.title || '',
      slug: blog.slug || '',
      coverImage: blog.coverImage || blog.image || '',
      category: blog.category || 'Jewellery Guide',
      excerpt: blog.excerpt || '',
      content: blog.content || '',
      author: blog.author || 'Noorika Jewels Editorial',
      publishDate: blog.publishDate
        ? new Date(blog.publishDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      isPublished: Boolean(blog.isPublished ?? blog.published)
    })
    setError('')
    setMessage('')
    setShowBlogForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelBlog = () => {
    setShowBlogForm(false)
    setEditingBlogId(null)
    setBlogForm(emptyBlog)
  }

  const handlePreviewBlog = blog => {
    setPreviewBlog(blog)
  }

  const handleSaveBlog = async e => {
    e.preventDefault()

    const payload = {
      title: blogForm.title.trim(),
      slug: makeBlogSlug(blogForm.slug || blogForm.title),
      coverImage: blogForm.coverImage.trim(),
      category: blogForm.category.trim(),
      excerpt: blogForm.excerpt.trim(),
      content: blogForm.content.trim(),
      author: blogForm.author.trim(),
      publishDate: blogForm.publishDate,
      isPublished: Boolean(blogForm.isPublished)
    }

    if (!payload.title) return setError('Blog title is required.')
    if (!payload.coverImage) return setError('Blog cover image URL is required.')
    if (!payload.excerpt) return setError('Blog short excerpt is required.')
    if (!payload.content) return setError('Blog article content is required.')
    if (!payload.author) return setError('Blog author is required.')
    if (!payload.publishDate) return setError('Publish date is required.')

    try {
      setSavingBlog(true)
      setError('')
      setMessage('')

      if (editingBlogId) {
        await apiRequest(`/blogs/${editingBlogId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        })
        setMessage('Blog updated successfully.')
      } else {
        await apiRequest('/blogs', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        setMessage('Blog created successfully.')
      }

      setShowBlogForm(false)
      setEditingBlogId(null)
      setBlogForm(emptyBlog)
      await loadBlogs()
    } catch (err) {
      setError(err.message || 'Unable to save blog.')
    } finally {
      setSavingBlog(false)
    }
  }

  const handleToggleBlog = async blog => {
    try {
      setError('')
      setMessage('')
      await apiRequest(`/blogs/${blog._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isPublished: !Boolean(blog.isPublished ?? blog.published)
        })
      })
      setMessage(
        `${Boolean(blog.isPublished ?? blog.published) ? 'Blog unpublished.' : 'Blog published.'}`
      )
      await loadBlogs()
    } catch (err) {
      setError(err.message || 'Unable to change blog status.')
    }
  }

  const handleDeleteBlog = async blog => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${blog.title}"? This action cannot be undone.`
    )
    if (!confirmed) return

    try {
      setError('')
      setMessage('')
      await apiRequest(`/blogs/${blog._id}`, { method: 'DELETE' })
      setMessage('Blog deleted successfully.')
      if (previewBlog?._id === blog._id) setPreviewBlog(null)
      await loadBlogs()
    } catch (err) {
      setError(err.message || 'Unable to delete blog.')
    }
  }

  const formatBlogDate = value => {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  // =========================
  // Products API
  // =========================
  const loadProducts = async () => {
    try {
      setLoadingProducts(true)
      setError('')

      const result = await adminService.products()

      setProducts(
        result?.data ||
        result?.products ||
        []
      )
    } catch (err) {
      setError(err.message || 'Unable to load products')
    } finally {
      setLoadingProducts(false)
    }
  }

  // =========================
  // Orders API
  // =========================
  const loadOrders = async () => {
    try {
      setLoadingOrders(true)
      setError('')

      const result = await apiRequest('/orders?all=true')
      setOrders(result?.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load orders')
    } finally {
      setLoadingOrders(false)
    }
  }

  // =========================
  // Update Order Status
  // =========================
  const handleOrderStatus = async (orderId, status, courier = courierName, tracking = trackingNumber) => {
    try {
      setUpdatingOrderId(orderId)
      setError('')
      setMessage('')

      const result = await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          courierName: courier.trim(),
          trackingNumber: tracking.trim()
        })
      })

      if (!result?.success) {
        throw new Error(result?.message || 'Unable to update order')
      }

      const updatedOrder = result.data

      setOrders(prev =>
        prev.map(order =>
          order._id === orderId ? updatedOrder : order
        )
      )

      setSelectedOrder(prev =>
        prev?._id === orderId ? updatedOrder : prev
      )

      setMessage(`Order status changed to ${status.replace(/_/g, ' ')}.`)

      setCourierName(updatedOrder?.courierName || courier.trim())
      setTrackingNumber(updatedOrder?.trackingNumber || tracking.trim())
    } catch (err) {
      setError(err.message || 'Unable to update order status')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  // =========================
  // Order Helpers
  // =========================
  const formatDate = value => {
    if (!value) return '—'
    return new Date(value).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  const orderCustomer = order =>
    order?.shippingAddress?.name ||
    order?.user?.name ||
    'Customer'

  const orderEmail = order =>
    order?.shippingAddress?.email ||
    order?.user?.email ||
    '—'

  const orderPhone = order =>
    order?.shippingAddress?.phone || '—'

  const statusOptions = [
    'pending',
    'confirmed',
    'processing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled'
  ]

  const statusLabel = status =>
    status
      .replace(/_/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase())

  // =========================
  // Form Input Handler
  // =========================
  const handleChange = e => {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleShippingChange = e => {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      shipping: {
        ...prev.shipping,
        [name]: value
      }
    }))
  }

  // =========================
  // Multiple Product Images
  // =========================
  const handleImageChange = (index, value) => {
    setForm(prev => ({
      ...prev,
      images: prev.images.map((image, imageIndex) =>
        imageIndex === index ? value : image
      )
    }))
  }

  const addImageField = () => {
    setForm(prev => ({
      ...prev,
      images: [...prev.images, '']
    }))
  }

  const removeImageField = index => {
    setForm(prev => {
      const images = prev.images.filter((_, imageIndex) => imageIndex !== index)
      return {
        ...prev,
        images: images.length ? images : ['']
      }
    })
  }

  // =========================
  // Open Add Product Form
  // =========================
  const handleAddProduct = () => {
    setEditingId(null)
    setForm(emptyProduct)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  // =========================
  // Open Edit Product Form
  // =========================
  const handleEditProduct = product => {
    setEditingId(product._id)

    setForm({
      name: product.name || '',
      slug: product.slug || '',
      description: product.description || '',
      category: product.category || '',
      mrp: product.mrp ?? product.compareAtPrice ?? '',
      price: product.price ?? '',
      stock: product.stock ?? '',
      shipping: {
        weight: product.shipping?.weight ?? '',
        length: product.shipping?.length ?? '',
        breadth: product.shipping?.breadth ?? '',
        height: product.shipping?.height ?? ''
      },
      images: Array.isArray(product.images) && product.images.length
        ? product.images
        : [''],
      productDetails: product.productDetails || '',
      shippingPayment: product.shippingPayment || '',
      returnExchange: product.returnExchange || ''
    })

    setError('')
    setMessage('')
    setShowForm(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // =========================
  // Close Product Form
  // =========================
  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyProduct)
    setError('')
  }

  // =========================
  // Submit Product
  // =========================
  const handleSubmit = async e => {
    e.preventDefault()

    setError('')
    setMessage('')

    // Basic validation
    if (!form.name.trim()) {
      setError('Product name is required.')
      return
    }

    if (!form.slug.trim()) {
      setError('Product slug is required.')
      return
    }

    if (!form.description.trim()) {
      setError('Product description is required.')
      return
    }

    if (!form.category.trim()) {
      setError('Product category is required.')
      return
    }

    if (form.mrp === '' || Number(form.mrp) < 0) {
      setError('Please enter a valid MRP.')
      return
    }

    if (form.price === '' || Number(form.price) < 0) {
      setError('Please enter a valid selling price.')
      return
    }

    if (Number(form.price) > Number(form.mrp)) {
      setError('Selling price cannot be higher than MRP.')
      return
    }

    if (form.stock !== '' && Number(form.stock) < 0) {
      setError('Stock cannot be negative.')
      return
    }

    if (form.shipping.weight === '' || Number(form.shipping.weight) <= 0) {
      setError('Please enter a valid shipping weight.')
      return
    }

    if (form.shipping.length === '' || Number(form.shipping.length) <= 0) {
      setError('Please enter a valid package length.')
      return
    }

    if (form.shipping.breadth === '' || Number(form.shipping.breadth) <= 0) {
      setError('Please enter a valid package breadth.')
      return
    }

    if (form.shipping.height === '' || Number(form.shipping.height) <= 0) {
      setError('Please enter a valid package height.')
      return
    }

    const productImages = form.images
      .map(url => url.trim())
      .filter(Boolean)

    if (!productImages.length) {
      setError('Please add at least one product image URL.')
      return
    }

    // Convert form data to backend format
    const productData = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim(),
      category: form.category.trim(),
      mrp: Number(form.mrp),
      compareAtPrice: Number(form.mrp),
      price: Number(form.price),
      stock:
        form.stock === ''
          ? 0
          : Number(form.stock),
      shipping: {
        weight: Number(form.shipping.weight),
        length: Number(form.shipping.length),
        breadth: Number(form.shipping.breadth),
        height: Number(form.shipping.height)
      },
      images: productImages,
      productDetails: form.productDetails.trim(),
      shippingPayment: form.shippingPayment.trim(),
      returnExchange: form.returnExchange.trim()
    }

    try {
      setSaving(true)

      if (editingId) {
        // Update existing product
        await adminService.updateProduct(
          editingId,
          productData
        )

        setMessage('Product updated successfully.')
      } else {
        // Create new product
        await adminService.createProduct(
          productData
        )

        setMessage('Product added successfully.')
      }

      setForm(emptyProduct)
      setEditingId(null)
      setShowForm(false)

      await loadProducts()
      await loadDashboard()
    } catch (err) {
      setError(
        err.message ||
        'Unable to save product.'
      )
    } finally {
      setSaving(false)
    }
  }

  // =========================
  // Archive Product
  // =========================
  const handleArchive = async product => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${product.name}"?`
    )

    if (!confirmed) return

    try {
      setError('')
      setMessage('')

      await adminService.archiveProduct(
        product._id
      )

      setMessage(
        'Product archived successfully.'
      )

      await loadProducts()
      await loadDashboard()
    } catch (err) {
      setError(
        err.message ||
        'Unable to archive product.'
      )
    }
  }

  // =========================
  // Admin Access Check
  // =========================
  if (user?.role !== 'admin') {
    return (
      <main className="page xaaj-admin-v2">
<style>{`
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600&display=swap');
.xaaj-admin-v2{--ink:#24221f;--muted:#777169;--line:#e9e3da;--paper:#fffdf9;--cream:#f5f1ea;--accent:#8b6a43;--dark:#26231f;max-width:1500px!important;margin:0 auto!important;padding:34px 38px 90px!important;background:radial-gradient(circle at 85% 0%,rgba(139,106,67,.08),transparent 30%),#f8f5ef!important;font-family:'DM Sans',sans-serif;color:var(--ink)}
.xaaj-admin-v2 *{box-sizing:border-box}.xaaj-admin-v2 h1,.xaaj-admin-v2 h2,.xaaj-admin-v2 h3{font-family:'Playfair Display',serif;letter-spacing:-.025em}.xaaj-admin-v2 h1{font-size:42px!important;margin:4px 0 8px!important}.xaaj-admin-v2 h2{font-size:28px!important}.xaaj-admin-v2 p{color:var(--muted);line-height:1.65}.xaaj-admin-v2 .wrap{max-width:none!important}
/* header */
.xaaj-admin-v2 .admin-header,.xaaj-admin-v2 header:first-child{background:linear-gradient(135deg,#292620,#40382f)!important;color:#fff!important;border:0!important;border-radius:24px!important;padding:30px 34px!important;box-shadow:0 22px 55px rgba(38,35,31,.16)!important;position:relative;overflow:hidden}.xaaj-admin-v2 .admin-header:after,.xaaj-admin-v2 header:first-child:after{content:'';position:absolute;right:-90px;top:-100px;width:280px;height:280px;border:1px solid rgba(255,255,255,.12);border-radius:50%;box-shadow:0 0 0 45px rgba(255,255,255,.035),0 0 0 90px rgba(255,255,255,.025)}
/* buttons */
.xaaj-admin-v2 button,.xaaj-admin-v2 .button{appearance:none!important;border:1px solid #d8d0c4!important;background:#fff!important;color:#292621!important;border-radius:12px!important;padding:11px 17px!important;font:600 13px 'DM Sans',sans-serif!important;letter-spacing:.01em!important;cursor:pointer!important;transition:all .2s ease!important;box-shadow:0 2px 0 rgba(0,0,0,.02)!important}.xaaj-admin-v2 button:hover:not(:disabled){transform:translateY(-2px)!important;border-color:#b7a58e!important;box-shadow:0 9px 22px rgba(49,41,31,.10)!important}.xaaj-admin-v2 button.button,.xaaj-admin-v2 button[type=submit]{background:#292621!important;color:#fff!important;border-color:#292621!important;box-shadow:0 8px 20px rgba(41,38,33,.18)!important}.xaaj-admin-v2 button.button:hover,.xaaj-admin-v2 button[type=submit]:hover{background:#8b6a43!important;border-color:#8b6a43!important}.xaaj-admin-v2 button:disabled{opacity:.45!important;cursor:not-allowed!important;transform:none!important}
/* sections */
.xaaj-admin-v2 section{background:rgba(255,253,249,.92)!important;border:1px solid var(--line)!important;border-radius:22px!important;padding:30px!important;margin-bottom:28px!important;box-shadow:0 12px 35px rgba(63,53,41,.055)!important;backdrop-filter:blur(8px)}
.xaaj-admin-v2 section:hover{box-shadow:0 18px 45px rgba(63,53,41,.075)!important}.xaaj-admin-v2 .summary{position:relative!important;background:linear-gradient(145deg,#fffefa,#f4eee5)!important;border:1px solid #e5ddd2!important;border-radius:20px!important;padding:24px!important;min-height:125px!important;box-shadow:0 12px 28px rgba(57,47,35,.07)!important;overflow:hidden}.xaaj-admin-v2 .summary:after{content:'';position:absolute;right:-28px;bottom:-38px;width:100px;height:100px;border:1px solid rgba(139,106,67,.16);border-radius:50%}.xaaj-admin-v2 .summary strong{display:block!important;font-size:31px!important;font-family:'Playfair Display',serif!important}.xaaj-admin-v2 .summary span{display:block!important;margin-top:8px!important;color:var(--muted)!important;font-size:12px!important;text-transform:uppercase!important;letter-spacing:.12em!important}
/* controls */
.xaaj-admin-v2 input:not([type=checkbox]),.xaaj-admin-v2 textarea,.xaaj-admin-v2 select{background:#fffefa!important;border:1px solid #ded7cd!important;border-radius:11px!important;padding:12px 14px!important;color:#2c2925!important;outline:none!important;transition:.2s!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.025)!important}.xaaj-admin-v2 input:not([type=checkbox]):focus,.xaaj-admin-v2 textarea:focus,.xaaj-admin-v2 select:focus{border-color:#9b7c58!important;box-shadow:0 0 0 4px rgba(139,106,67,.10)!important}.xaaj-admin-v2 label{font-weight:600!important;font-size:13px!important;color:#4c4741!important}
/* lists/cards */
.xaaj-admin-v2 img{border-radius:14px}.xaaj-admin-v2 [style*="border: '1px solid #e5e5e5'"]{border-color:#e7dfd5!important;border-radius:15px!important;background:#fffefa!important}.xaaj-admin-v2 small{color:#8b857d!important}.xaaj-admin-v2 .eyebrow{text-transform:uppercase!important;letter-spacing:.16em!important;font-size:10px!important;font-weight:700!important;color:#9a7954!important}
/* status */
.xaaj-admin-v2 [style*="borderRadius: '999px'"]{box-shadow:0 2px 8px rgba(0,0,0,.04)!important}
/* message */
.xaaj-admin-v2 div[style*="background: '#edf7ed'"]{border:1px solid #cfe2d0!important;border-radius:13px!important;box-shadow:0 8px 20px rgba(56,95,60,.07)!important}.xaaj-admin-v2 div[style*="background: '#fff1f0'"]{border:1px solid #edd0cd!important;border-radius:13px!important}
@media(max-width:900px){.xaaj-admin-v2{padding:20px 14px 60px!important}.xaaj-admin-v2 h1{font-size:32px!important}.xaaj-admin-v2 section{padding:21px!important;border-radius:18px!important}}
`}</style>
        <div className="wrap narrow">
          <h1>Admin access required</h1>

          <p>
            Sign in with an administrator
            account to manage the store.
          </p>
        </div>
      </main>
    )
  }

  // =========================
  // Admin UI
  // =========================
  return (
    <main className="page xaaj-admin-v2" data-active-section={activeSection}>
      <style>{`.xaaj-admin-v2{--ink:#25231f;--muted:#777169;--line:#e7e0d6;min-height:100vh!important;max-width:none!important;margin:0!important;padding:0!important;background:radial-gradient(circle at 82% 0%,rgba(154,116,72,.09),transparent 28%),#f7f4ee!important;font-family:'DM Sans',sans-serif;color:var(--ink)}
.xaaj-admin-v2 *{box-sizing:border-box}.xaaj-admin-v2 .admin-shell{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:100vh}.xaaj-admin-v2 .admin-sidebar{position:sticky;top:0;height:100vh;background:linear-gradient(180deg,#10271c,#0b1f16);color:#fff;padding:28px 18px;display:flex;flex-direction:column;z-index:20;box-shadow:14px 0 45px rgba(34,29,23,.12)}.xaaj-admin-v2 .brand-mark{padding:6px 12px 30px;border-bottom:1px solid rgba(255,255,255,.1);margin-bottom:22px}.xaaj-admin-v2 .brand-mark strong{font-family:'Playfair Display',serif;font-size:27px;letter-spacing:.08em;font-weight:500}.xaaj-admin-v2 .brand-mark span{display:block;margin-top:5px;color:#bdb5aa;font-size:9px;letter-spacing:.18em;text-transform:uppercase}.xaaj-admin-v2 .side-label{font-size:9px;text-transform:uppercase;letter-spacing:.18em;color:#8f887d;padding:0 12px 10px}.xaaj-admin-v2 .side-nav{display:grid;gap:5px}.xaaj-admin-v2 .side-nav button{width:100%!important;border:0!important;background:transparent!important;color:#bdb7ae!important;box-shadow:none!important;border-radius:12px!important;padding:12px 13px!important;display:flex!important;align-items:center!important;gap:12px!important;text-align:left!important;font:600 12px 'DM Sans',sans-serif!important;transform:none!important}.xaaj-admin-v2 .side-nav button:hover{background:rgba(47,112,72,.28)!important;color:#fff!important;border-color:rgba(82,157,105,.45)!important;transform:translateX(3px)!important}.xaaj-admin-v2 .side-nav button.active{background:linear-gradient(90deg,#2f7048,#245d3b)!important;color:#fff!important;box-shadow:0 8px 22px rgba(47,112,72,.28),inset 3px 0 #8bd19d!important}.xaaj-admin-v2 .side-nav button.active:hover{background:linear-gradient(90deg,#398356,#2f7048)!important}.xaaj-admin-v2 .side-icon{width:25px;height:25px;border:1px solid rgba(255,255,255,.13);border-radius:8px;display:grid;place-items:center;font-size:11px;color:#9dd5aa;flex:none}.xaaj-admin-v2 .side-footer{margin-top:auto;padding:15px 0 4px}.xaaj-admin-v2 .sidebar-logout{width:100%!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:10px!important;background:rgba(255,255,255,.045)!important;color:#d8ddd9!important;border:1px solid rgba(255,255,255,.13)!important;border-radius:12px!important;padding:11px 14px!important;box-shadow:none!important}.xaaj-admin-v2 .sidebar-logout:hover{background:#2f7048!important;border-color:#4d9666!important;color:#fff!important;transform:translateY(-1px)!important;box-shadow:0 8px 20px rgba(47,112,72,.25)!important}.xaaj-admin-v2 .sidebar-logout span:first-child{font-size:15px;color:#9bcda7}.xaaj-admin-v2 .admin-main{min-width:0;padding:28px 34px 70px}.xaaj-admin-v2 .content-width{max-width:1320px;margin:0 auto}.xaaj-admin-v2 .topbar{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:26px;padding:22px 26px;background:rgba(255,253,249,.88);border:1px solid var(--line);border-radius:20px;box-shadow:0 12px 35px rgba(63,53,41,.055);backdrop-filter:blur(10px)}.xaaj-admin-v2 .topbar h1,.xaaj-admin-v2 h1,.xaaj-admin-v2 h2,.xaaj-admin-v2 h3{font-family:'Playfair Display',serif;letter-spacing:-.025em}.xaaj-admin-v2 .topbar h1{font-size:32px!important;margin:3px 0 4px!important}.xaaj-admin-v2 .topbar p{margin:0;color:var(--muted);font-size:13px}.xaaj-admin-v2 .top-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.xaaj-admin-v2 .live-store-btn{display:inline-flex!important;align-items:center!important;gap:9px!important;background:#fff!important;color:#205c36!important;border:1px solid #a9c9b1!important;border-radius:999px!important;padding:10px 15px!important;box-shadow:0 5px 16px rgba(47,112,72,.10)!important}.xaaj-admin-v2 .live-store-btn:hover{background:#2f7048!important;color:#fff!important;border-color:#2f7048!important;box-shadow:0 9px 22px rgba(47,112,72,.24)!important}.xaaj-admin-v2 .live-dot{width:9px;height:9px;border-radius:50%;background:#35a85a;box-shadow:0 0 0 0 rgba(53,168,90,.55);animation:xaaj-live-pulse 1.25s infinite}.xaaj-admin-v2 .live-store-btn:hover .live-dot{background:#fff;box-shadow:0 0 0 0 rgba(255,255,255,.55)}@keyframes xaaj-live-pulse{0%{box-shadow:0 0 0 0 rgba(53,168,90,.55);opacity:1}70%{box-shadow:0 0 0 7px rgba(53,168,90,0);opacity:.72}100%{box-shadow:0 0 0 0 rgba(53,168,90,0);opacity:1}}.xaaj-admin-v2 button,.xaaj-admin-v2 .button{appearance:none!important;border:1px solid #d8d0c4!important;background:#fff!important;color:#292621!important;border-radius:11px!important;padding:10px 15px!important;font:600 12px 'DM Sans',sans-serif!important;cursor:pointer!important;transition:all .2s ease!important;box-shadow:0 2px 0 rgba(0,0,0,.02)!important}.xaaj-admin-v2 button:hover:not(:disabled){transform:translateY(-1px)!important;border-color:#3b8758!important;background:#eef8f1!important;color:#1f5c35!important;box-shadow:0 8px 18px rgba(47,112,72,.12)!important}.xaaj-admin-v2 button.button,.xaaj-admin-v2 button[type=submit]{background:#292621!important;color:#fff!important;border-color:#292621!important;box-shadow:0 7px 18px rgba(41,38,33,.18)!important}.xaaj-admin-v2 button.button:hover,.xaaj-admin-v2 button[type=submit]:hover{background:#2f7048!important;border-color:#2f7048!important;color:#fff!important;box-shadow:0 9px 22px rgba(47,112,72,.24)!important}.xaaj-admin-v2 button:disabled{opacity:.45!important;cursor:not-allowed!important;transform:none!important}.xaaj-admin-v2 section{background:rgba(255,253,249,.94)!important;border:1px solid var(--line)!important;border-radius:20px!important;padding:28px!important;margin-bottom:26px!important;box-shadow:0 12px 35px rgba(63,53,41,.055)!important}.xaaj-admin-v2 .summary{background:linear-gradient(145deg,#fffefa,#f2ece2)!important;border:1px solid #e4dcd1!important;border-radius:18px!important;padding:23px!important;min-height:120px!important;box-shadow:0 10px 25px rgba(57,47,35,.065)!important}.xaaj-admin-v2 .summary strong{font-family:'Playfair Display',serif!important;font-size:30px!important}.xaaj-admin-v2 .summary span{display:block!important;margin-top:7px!important;color:var(--muted)!important;font-size:11px!important;text-transform:uppercase!important;letter-spacing:.12em!important}.xaaj-admin-v2 input:not([type=checkbox]),.xaaj-admin-v2 textarea,.xaaj-admin-v2 select{background:#fffefa!important;border:1px solid #ded7cd!important;border-radius:10px!important;padding:11px 13px!important;color:#2c2925!important;outline:none!important;transition:.2s!important}.xaaj-admin-v2 input:not([type=checkbox]):focus,.xaaj-admin-v2 textarea:focus,.xaaj-admin-v2 select:focus{border-color:#9b7c58!important;box-shadow:0 0 0 4px rgba(139,106,67,.10)!important}.xaaj-admin-v2 label{font-weight:600!important;font-size:12px!important;color:#4c4741!important}.xaaj-admin-v2 img{border-radius:13px}.xaaj-admin-v2 .eyebrow{text-transform:uppercase!important;letter-spacing:.16em!important;font-size:9px!important;font-weight:700!important;color:#9a7954!important}.xaaj-admin-v2 small{color:#8b857d!important}.xaaj-admin-v2[data-active-section=dashboard] [data-admin-section]:not([data-admin-section=dashboard]),.xaaj-admin-v2[data-active-section=announcement] [data-admin-section]:not([data-admin-section=announcement]),.xaaj-admin-v2[data-active-section=hero] [data-admin-section]:not([data-admin-section=hero]),.xaaj-admin-v2[data-active-section=category-showcase] [data-admin-section]:not([data-admin-section=category-showcase]),.xaaj-admin-v2[data-active-section=blog] [data-admin-section]:not([data-admin-section=blog]),.xaaj-admin-v2[data-active-section=orders] [data-admin-section]:not([data-admin-section=orders]),.xaaj-admin-v2[data-active-section=products] [data-admin-section]:not([data-admin-section=products]),.xaaj-admin-v2[data-active-section=section-images] [data-admin-section]:not([data-admin-section=section-images]),.xaaj-admin-v2[data-active-section=promotional-banner] [data-admin-section]:not([data-admin-section=promotional-banner]){display:none!important}.xaaj-admin-v2 .side-icon svg{display:block}.xaaj-admin-v2 .sidebar-logout svg{color:#9bcda7;flex:none}.xaaj-admin-v2 .sidebar-logout:hover svg{color:#fff}.xaaj-admin-v2 .live-store-btn svg{flex:none}.xaaj-admin-v2 .product-header-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.xaaj-admin-v2 .product-header-actions button{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;min-height:39px!important}.xaaj-admin-v2 .product-add-btn{background:#292621!important;color:#fff!important;border-color:#292621!important;box-shadow:0 7px 18px rgba(41,38,33,.14)!important}.xaaj-admin-v2 .product-add-btn:hover{background:#2f7048!important;border-color:#2f7048!important;color:#fff!important;box-shadow:0 9px 22px rgba(47,112,72,.22)!important}.xaaj-admin-v2 .product-refresh-btn{background:#fff!important;color:#3f3a34!important}.xaaj-admin-v2 .product-refresh-btn:hover{background:#eef8f1!important;color:#1f5c35!important;border-color:#3b8758!important}.xaaj-admin-v2 .is-spinning{animation:xaaj-spin .8s linear infinite}@keyframes xaaj-spin{to{transform:rotate(360deg)}}
@media(max-width:900px){.xaaj-admin-v2 .admin-shell{grid-template-columns:1fr}.xaaj-admin-v2 .admin-sidebar{position:sticky;top:0;height:auto;padding:13px 12px}.xaaj-admin-v2 .brand-mark,.xaaj-admin-v2 .side-label{display:none}.xaaj-admin-v2 .side-footer{display:block;margin:0 0 0 8px;padding:0;flex:none}.xaaj-admin-v2 .sidebar-logout{width:auto!important;padding:9px 12px!important}.xaaj-admin-v2 .side-nav{display:flex;overflow-x:auto;gap:5px}.xaaj-admin-v2 .side-nav button{width:auto!important;white-space:nowrap;padding:9px 11px!important}.xaaj-admin-v2 .side-icon{display:none}.xaaj-admin-v2 .admin-main{padding:18px 14px 50px}.xaaj-admin-v2 .topbar{padding:18px}.xaaj-admin-v2 .topbar h1{font-size:27px!important}}
/* NOORIKA JEWELS luxury jewellery admin theme */
.xaaj-admin-v2{--ink:#261b20!important;--muted:#796d60!important;--line:#e9dfd2!important;background:#f4efe7!important;color:#261b20!important;font-family:'DM Sans',sans-serif!important}
.xaaj-admin-v2 .admin-shell{grid-template-columns:246px minmax(0,1fr)!important}
.xaaj-admin-v2 .admin-sidebar{background:linear-gradient(180deg,#352516 0%,#26151e 65%,#1b130d 100%)!important;box-shadow:10px 0 38px rgba(42,27,15,.14)!important;padding:28px 14px 20px!important}
.xaaj-admin-v2 .brand-mark{padding:8px 10px 28px!important;border-bottom-color:rgba(233,216,190,.18)!important}
.xaaj-admin-v2 .brand-mark strong{font-family:'Playfair Display',serif!important;font-size:15px!important;letter-spacing:.08em!important;line-height:1.45!important;display:block!important;color:#f4e7d3!important;white-space:normal!important}
.xaaj-admin-v2 .brand-mark span{color:#d2b18c!important;font-size:8px!important;letter-spacing:.15em!important}
.xaaj-admin-v2 .side-label{color:#b99a7c!important}
.xaaj-admin-v2 .side-nav button{color:#dfd0bd!important;border-radius:10px!important;font-size:12px!important;padding:12px 11px!important}
.xaaj-admin-v2 .side-nav button:hover{background:rgba(196,151,99,.14)!important;color:#fff7ec!important;border-color:transparent!important;transform:translateX(2px)!important}
.xaaj-admin-v2 .side-nav button.active{background:linear-gradient(110deg,#4c2638,#3a202d)!important;color:#fff7ec!important;box-shadow:inset 3px 0 #d6a56f,0 8px 20px rgba(15,9,4,.15)!important}
.xaaj-admin-v2 .side-icon{color:#d6b38a!important;border-color:rgba(225,196,161,.24)!important}
.xaaj-admin-v2 .sidebar-logout{background:rgba(255,255,255,.035)!important;border-color:rgba(225,196,161,.23)!important;color:#eadbc7!important}
.xaaj-admin-v2 .sidebar-logout svg{color:#d4b28a!important}
.xaaj-admin-v2 .sidebar-logout:hover{background:#4c2638!important;border-color:#8b6847!important;color:#fff!important}
.xaaj-admin-v2 .admin-main{padding:22px 28px 60px!important;background:radial-gradient(ellipse at 88% 0%,rgba(178,139,95,.10),transparent 32%),#f4efe7!important}
.xaaj-admin-v2 .content-width{max-width:1600px!important}
.xaaj-admin-v2 .topbar{background:rgba(255,252,247,.82)!important;border:1px solid #e8ded1!important;border-radius:18px!important;padding:17px 22px!important;box-shadow:0 7px 24px rgba(65,44,25,.045)!important;margin-bottom:20px!important}
.xaaj-admin-v2 .topbar h1{font-size:30px!important;color:#261b12!important}
.xaaj-admin-v2 .eyebrow{color:#9b704f!important;letter-spacing:.19em!important}
.xaaj-admin-v2 .topbar p{color:#837568!important}
.xaaj-admin-v2 button.button,.xaaj-admin-v2 button[type=submit],.xaaj-admin-v2 .product-add-btn{background:#3a202d!important;border-color:#3a202d!important;color:#fff8ef!important}
.xaaj-admin-v2 button.button:hover,.xaaj-admin-v2 button[type=submit]:hover,.xaaj-admin-v2 .product-add-btn:hover{background:#704050!important;border-color:#704050!important;color:#fff!important}
.xaaj-admin-v2 button:hover:not(:disabled){border-color:#b99b79!important;background:#f4eadc!important;color:#3a202d!important;box-shadow:0 7px 18px rgba(80,53,29,.10)!important}
.xaaj-admin-v2 section{background:rgba(255,252,247,.9)!important;border-color:#e9dfd2!important;border-radius:18px!important;box-shadow:0 8px 28px rgba(65,44,25,.045)!important;padding:24px!important;margin-bottom:20px!important}
.xaaj-admin-v2 .summary{background:linear-gradient(145deg,#fffdf9,#f0e7db)!important;border-color:#e6d9c8!important;border-radius:16px!important;box-shadow:0 6px 20px rgba(65,44,25,.055)!important;min-height:116px!important}
.xaaj-admin-v2 .summary strong{font-size:29px!important;color:#261b12!important}
.xaaj-admin-v2 .summary span{color:#87735f!important;letter-spacing:.14em!important}
.xaaj-admin-v2 input:not([type=checkbox]),.xaaj-admin-v2 textarea,.xaaj-admin-v2 select{background:#fffdf9!important;border-color:#e2d6c8!important;border-radius:9px!important}
.xaaj-admin-v2 input:not([type=checkbox]):focus,.xaaj-admin-v2 textarea:focus,.xaaj-admin-v2 select:focus{border-color:#a78661!important;box-shadow:0 0 0 3px rgba(167,134,97,.12)!important}
.xaaj-admin-v2 .noorika-dashboard-hero{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:flex-start;gap:24px;min-height:250px;overflow:hidden;margin:0 0 18px!important;padding:30px 34px!important;border:1px solid rgba(255,255,255,.72)!important;border-radius:18px!important;background:radial-gradient(ellipse at 12% 10%,rgba(255,255,255,.82) 0%,transparent 42%),radial-gradient(ellipse at 88% 85%,rgba(192,126,150,.28) 0%,transparent 38%),linear-gradient(125deg,#f9ead8 0%,#f6e0d7 42%,#ead3dc 72%,#d9c9dc 100%)!important;box-shadow:0 12px 30px rgba(91,54,68,.08)!important}
.xaaj-admin-v2 .noorika-hero-copy{position:relative;z-index:2;max-width:460px}
.xaaj-admin-v2 .noorika-hero-eyebrow{font-size:10px;font-weight:700;letter-spacing:.22em;color:#6e4d2e}
.xaaj-admin-v2 .noorika-dashboard-hero h2{font-size:clamp(30px,3vw,43px)!important;line-height:1.05!important;margin:12px 0 10px!important;color:#26151e!important}
.xaaj-admin-v2 .noorika-dashboard-hero p{max-width:390px;margin:0 0 17px!important;color:#4f4032!important;font-size:13px;line-height:1.65}
.xaaj-admin-v2 .noorika-dashboard-hero .noorika-hero-cta{display:inline-flex!important;align-items:center!important;gap:9px!important;background:#3a202d!important;color:#fff8ef!important;border-color:#3a202d!important;border-radius:8px!important;padding:12px 17px!important}
.xaaj-admin-v2 .noorika-dashboard-hero .noorika-hero-cta:hover{background:#704050!important;color:#fff!important}
.xaaj-admin-v2 .noorika-hero-quote{position:relative;z-index:2;align-self:flex-start;margin:8px 10px 0 auto;color:#332216;font-family:'Playfair Display',serif;font-size:clamp(19px,2vw,27px);font-style:italic;line-height:1.3;text-align:right;text-shadow:0 1px 10px rgba(255,255,255,.4)}
.xaaj-admin-v2 .product-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px!important}
.xaaj-admin-v2 [data-admin-section=dashboard]{margin-bottom:18px!important}
.xaaj-admin-v2 h2{color:#2b2017!important}
.xaaj-admin-v2 img{border-radius:10px!important}
@media(max-width:1100px){.xaaj-admin-v2 .admin-shell{grid-template-columns:220px minmax(0,1fr)!important}.xaaj-admin-v2 .admin-main{padding:18px 18px 50px!important}.xaaj-admin-v2 .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.xaaj-admin-v2 .noorika-dashboard-hero{min-height:220px;padding:24px!important}}
@media(max-width:900px){.xaaj-admin-v2 .admin-shell{grid-template-columns:1fr!important}.xaaj-admin-v2 .admin-sidebar{background:#2c1e12!important;padding:12px!important}.xaaj-admin-v2 .side-nav button.active{background:#4c2638!important}.xaaj-admin-v2 .admin-main{padding:14px 12px 40px!important}.xaaj-admin-v2 .noorika-dashboard-hero{min-height:230px;padding:22px!important}.xaaj-admin-v2 .noorika-dashboard-hero h2{font-size:32px!important}.xaaj-admin-v2 .topbar{align-items:flex-start!important;gap:12px!important;flex-wrap:wrap!important}.xaaj-admin-v2 .topbar h1{font-size:26px!important}}
@media(max-width:520px){.xaaj-admin-v2 .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}.xaaj-admin-v2 .summary{padding:15px!important;min-height:100px!important}.xaaj-admin-v2 .summary strong{font-size:23px!important}.xaaj-admin-v2 .noorika-dashboard-hero{min-height:240px!important}.xaaj-admin-v2 .noorika-dashboard-hero p{max-width:250px}.xaaj-admin-v2 section{padding:17px!important}}

/* Noorika dashboard finish */
.xaaj-admin-v2 .noorika-dashboard-hero{background:radial-gradient(ellipse at 82% 18%,rgba(255,255,255,.78),transparent 32%),linear-gradient(118deg,#f7ead9 0%,#ead8c4 48%,#d8c1a7 100%)!important;border:1px solid #e5d3bd!important;box-shadow:0 14px 34px rgba(79,51,31,.08)!important}
.xaaj-admin-v2 .noorika-dashboard-hero h2{color:#38251b!important}
.xaaj-admin-v2 .noorika-dashboard-hero p{color:#665244!important}
.xaaj-admin-v2 .noorika-hero-eyebrow{color:#8c633c!important}
.xaaj-admin-v2 .noorika-dashboard-hero .noorika-hero-cta{background:#6f482c!important;border-color:#6f482c!important;color:#fffaf3!important}
.xaaj-admin-v2 .noorika-dashboard-hero .noorika-hero-cta:hover{background:#4b2d20!important;color:#fff!important}
.xaaj-admin-v2 .side-nav button.active{background:linear-gradient(110deg,#6f482c,#513222)!important;box-shadow:inset 3px 0 #d8b17e,0 8px 20px rgba(15,9,4,.15)!important}
.xaaj-admin-v2 .side-nav button:hover{border-color:rgba(185,139,87,.35)!important}
.xaaj-admin-v2 button:hover:not(:disabled){border-color:#a78661!important;background:#f8f0e6!important;color:#553820!important;box-shadow:0 8px 18px rgba(91,62,36,.10)!important}
.xaaj-admin-v2 button.button,.xaaj-admin-v2 button[type=submit]{background:#5b3925!important;border-color:#5b3925!important;color:#fffaf3!important}
.xaaj-admin-v2 button.button:hover,.xaaj-admin-v2 button[type=submit]:hover{background:#3e281c!important;color:#fff!important}
.xaaj-admin-v2 .live-store-btn{color:#5b3925!important;border-color:#c8ad8c!important}
.xaaj-admin-v2 .live-store-btn:hover{background:#5b3925!important;color:#fff!important;border-color:#5b3925!important}
`}
</style>
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="brand-mark"><strong>NOORIKA JEWELS</strong><span>Jewellery for every moment</span></div>
          <div className="side-label">Store Management</div>
          <nav className="side-nav">
            {[
              ['dashboard', 'Overview', FiGrid],
              ['announcement', 'Announcement', FiBell],
              ['promotional-banner', 'Promotional Banner', FiImage],
              ['hero', 'Hero Media', FiImage],
              ['category-showcase', 'Category Showcase', FiImage],
              ['section-images', 'Section Images', FiImage],
              ['blog', 'Blog', FiEdit3],
              ['orders', 'Orders', FiClock],
              ['products', 'Products', FiPackage]
            ].map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                className={activeSection === key ? 'active' : ''}
                onClick={() => {
                  setActiveSection(key)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              >
                <span className="side-icon">
                  <Icon size={15} strokeWidth={1.8} />
                </span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="side-footer">
            <button
              type="button"
              className="sidebar-logout"
              onClick={async () => {
                await logout()
                window.location.href = '/account'
              }}
            >
              <FiLogOut size={15} strokeWidth={1.8} />
              <span>Logout</span>
            </button>
          </div>
        </aside>
        <div className="admin-main">
          <div className="content-width">


        <div className="topbar">
          <div>
            <span className="eyebrow">NOORIKA JEWELS / ADMIN</span>
            <h1>{activeSection === 'dashboard' ? 'Store overview' : activeSection === 'announcement' ? 'Announcement bar' : activeSection === 'promotional-banner' ? 'Promotional Banner' : activeSection === 'hero' ? 'Hero media' : activeSection === 'category-showcase' ? 'Category Showcase' : activeSection === 'section-images' ? 'Section images' : activeSection === 'blog' ? 'Blog management' : activeSection === 'orders' ? 'Customer orders' : 'Product management'}</h1>
            <p>Manage your jewellery collections, products and customer orders.</p>
          </div>
          <div className="top-actions">
            <button
              type="button"
              className="live-store-btn"
              onClick={() =>
  window.open(
    '/?xaajPreview=1',
    '_blank',
    'noopener,noreferrer'
  )
}
              title="Open live store"
            >
              <span className="live-dot" />
              <FiExternalLink size={14} strokeWidth={1.8} />
              <span>Live Store</span>
            </button>
          </div>
        </div>

        {/* =========================
            Success Message
        ========================== */}
        {message && (
          <div
            style={{
              padding: '14px 16px',
              marginBottom: '20px',
              borderRadius: '8px',
              background: '#edf7ed',
              color: '#246b2a'
            }}
          >
            {message}
          </div>
        )}

        {/* =========================
            Error Message
        ========================== */}
        {error && (
          <div
            style={{
              padding: '14px 16px',
              marginBottom: '20px',
              borderRadius: '8px',
              background: '#fff1f0',
              color: '#b42318'
            }}
          >
            {error}
          </div>
        )}

        {/* =========================
            NOORIKA JEWELS Dashboard
        ========================== */}
        <section className="noorika-dashboard-hero" data-admin-section="dashboard">
          <div className="noorika-hero-copy">
            <span className="noorika-hero-eyebrow">WELCOME BACK</span>
            <h2>Manage your<br />jewellery store</h2>
            <p>Manage your jewellery collections, track customer orders and grow Noorika Jewels.</p>
            <button type="button" className="noorika-hero-cta" onClick={handleAddProduct}>
              <FiPlus size={16} /> Add New Product
            </button>
          </div>
        </section>

        {/* =========================
            Dashboard Stats
        ========================== */}
        {dashboard && (
          <section data-admin-section="dashboard"
            style={{
              marginBottom: '50px'
            }}
          >
            <div className="product-grid">

              <div className="summary">
                <strong>
                  {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(dashboard.sales ?? 0))}
                </strong>

                <span>
                  Total sales
                </span>
              </div>

              <div className="summary">
                <strong>
                  {dashboard.orders ?? 0}
                </strong>

                <span>
                  Orders
                </span>
              </div>

              <div className="summary">
                <strong>
                  {dashboard.customers ?? 0}
                </strong>

                <span>
                  Customers
                </span>
              </div>

              <div className="summary">
                <strong>
                  {dashboard.lowStock ?? 0}
                </strong>

                <span>
                  Low stock
                </span>
              </div>

            </div>
          </section>
        )}

        {/* =========================
            Announcement Bar Management
        ========================== */}
        <section data-admin-section="announcement"
          style={{
            marginBottom: '50px',
            padding: '28px',
            border: '1px solid #e5e5e5',
            borderRadius: '12px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '20px',
              flexWrap: 'wrap',
              marginBottom: '24px'
            }}
          >
            <div>
              <span className="eyebrow">Website Content</span>
              <h2>Announcement Bar</h2>
              <p>
                Update the message shown in the announcement bar on the
                customer website.
              </p>
            </div>

            <div
              style={{
                padding: '8px 12px',
                borderRadius: '999px',
                background: announcementEnabled ? '#edf7ed' : '#f5f5f5',
                color: announcementEnabled ? '#246b2a' : '#666',
                fontSize: '13px',
                fontWeight: 600
              }}
            >
              {announcementEnabled ? 'Live on website' : 'Hidden'}
            </div>
          </div>

          {loadingAnnouncement ? (
            <p>Loading announcement...</p>
          ) : (
            <form onSubmit={handleSaveAnnouncement}>
              <label
                htmlFor="announcement-text"
                style={{ display: 'block', marginBottom: '8px' }}
              >
                Announcement Message *
              </label>

              <textarea
                id="announcement-text"
                value={announcementText}
                onChange={e => setAnnouncementText(e.target.value)}
                placeholder="Example: Free shipping on orders over ₹1,000"
                rows={3}
                maxLength={200}
                style={{
                  width: '100%',
                  marginBottom: '8px',
                  resize: 'vertical'
                }}
                required
              />

              <small>
                Maximum 200 characters.
              </small>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginTop: '18px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={announcementEnabled}
                  onChange={e => setAnnouncementEnabled(e.target.checked)}
                />
                Show announcement on website
              </label>

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginTop: '18px'
                }}
              >
                <button
                  type="submit"
                  className="button"
                  disabled={savingAnnouncement || loadingAnnouncement}
                >
                  {savingAnnouncement ? 'Saving...' : 'Save Announcement'}
                </button>

                <button
                  type="button"
                  onClick={loadAnnouncement}
                  disabled={savingAnnouncement || loadingAnnouncement}
                >
                  Refresh
                </button>
              </div>
            </form>
          )}
        </section>

        {/* =========================
            Promotional Banner Management
        ========================== */}
        <section data-admin-section="promotional-banner" style={{ marginBottom: '50px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '18px', flexWrap: 'wrap', marginBottom: '22px' }}>
            <div>
              <span className="eyebrow">Homepage Content</span>
              <h2>Promotional Banner</h2>
              <p>Manage the promotional banner displayed on the Noorika Jewels homepage.</p>
            </div>
            <span style={{
              padding: '8px 12px',
              borderRadius: '999px',
              background: promotionalBanner.enabled ? '#edf7ed' : '#f5f1eb',
              color: promotionalBanner.enabled ? '#246b2a' : '#766b5e',
              fontSize: '12px',
              fontWeight: 600
            }}>
              {promotionalBanner.enabled ? 'Live on website' : 'Hidden'}
            </span>
          </div>

          {loadingPromotionalBanner ? (
            <p>Loading promotional banner...</p>
          ) : (
            <form onSubmit={handleSavePromotionalBanner}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
                <div style={{ display: 'grid', gap: '14px', alignContent: 'start' }}>
                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Background Image URL *</span>
                    <input
                      type="url"
                      value={promotionalBanner.image}
                      onChange={e => handlePromotionalBannerChange('image', e.target.value)}
                      placeholder="https://example.com/banner-image.jpg"
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Small Heading</span>
                    <input
                      value={promotionalBanner.eyebrow}
                      onChange={e => handlePromotionalBannerChange('eyebrow', e.target.value)}
                      placeholder="THE DIWALI EDIT"
                      maxLength={80}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Main Headline</span>
                    <input
                      value={promotionalBanner.title}
                      onChange={e => handlePromotionalBannerChange('title', e.target.value)}
                      placeholder="25% OFF"
                      maxLength={100}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Description</span>
                    <textarea
                      value={promotionalBanner.body}
                      onChange={e => handlePromotionalBannerChange('body', e.target.value)}
                      placeholder="ON SELECTED STYLES"
                      rows={3}
                      maxLength={240}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Button Text</span>
                    <input
                      value={promotionalBanner.buttonText}
                      onChange={e => handlePromotionalBannerChange('buttonText', e.target.value)}
                      placeholder="SHOP NOW"
                      maxLength={40}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '7px' }}>
                    <span>Button Redirect URL</span>
                    <input
                      value={promotionalBanner.link}
                      onChange={e => handlePromotionalBannerChange('link', e.target.value)}
                      placeholder="/shop"
                      maxLength={500}
                    />
                  </label>
                </div>

                <div style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '8px', color: '#4c4741' }}>
                    Banner Image Preview
                  </span>
                  {promotionalBanner.image ? (
                    <img
                      src={promotionalBanner.image}
                      alt="Promotional banner preview"
                      onError={e => { e.currentTarget.style.display = 'none' }}
                      style={{ width: '100%', maxHeight: '360px', objectFit: 'cover', border: '1px solid #e8dfd3', borderRadius: '12px' }}
                    />
                  ) : (
                    <div style={{ minHeight: '220px', display: 'grid', placeItems: 'center', padding: '24px', textAlign: 'center', background: '#f3ede4', border: '1px dashed #cdbba5', borderRadius: '12px', color: '#87735f', fontSize: '13px' }}>
                      Add a public image URL to see the banner preview.
                    </div>
                  )}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '22px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={promotionalBanner.enabled}
                  onChange={e => handlePromotionalBannerChange('enabled', e.target.checked)}
                />
                Show promotional banner on homepage
              </label>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '20px' }}>
                <button type="submit" className="button" disabled={savingPromotionalBanner || loadingPromotionalBanner}>
                  {savingPromotionalBanner ? 'Saving...' : 'Save Promotional Banner'}
                </button>
                <button type="button" onClick={loadPromotionalBanner} disabled={savingPromotionalBanner || loadingPromotionalBanner}>
                  <FiRefreshCw size={14} /> Refresh
                </button>
              </div>
            </form>
          )}
        </section>

        {/* =========================
            Homepage Hero Slides: fixed category order
        ========================== */}
        <section data-admin-section="category-showcase"
          style={{ marginBottom: '40px', padding: '28px', border: '1px solid #e5e5e5', borderRadius: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <div>
              <span className="eyebrow">Homepage Content</span>
              <h2>Category Showcase</h2>
              <p>Manage the six jewellery category images shown on the homepage. Use a public image URL.</p>
            </div>
            <button type="button" onClick={loadCategoryShowcase} disabled={loadingCategoryShowcase}>
              <FiRefreshCw size={14} /> {loadingCategoryShowcase ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
          <div className="tpe-admin-category-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
            {categoryShowcase.map((item, index) => (
              <div key={item.title} style={{ minWidth: 0, padding: '16px', border: '1px solid #e8e0d5', borderRadius: '10px', background: '#fffdf9' }}>
                <h3 style={{ marginTop: 0 }}>{item.title}</h3>
                {item.image && <img src={item.image} alt={item.alt || item.title} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '7px', marginBottom: '12px' }} />}
                <label style={{ display: 'grid', gap: '6px', marginBottom: '12px' }}>
                  <span>Image URL</span>
                  <input value={item.image} placeholder="https://..." onChange={event => setCategoryShowcase(prev => prev.map((entry, i) => i === index ? { ...entry, image: event.target.value } : entry))} />
                </label>
                <label style={{ display: 'grid', gap: '6px', marginBottom: '12px' }}>
                  <span>Alt text</span>
                  <input value={item.alt || ''} onChange={event => setCategoryShowcase(prev => prev.map((entry, i) => i === index ? { ...entry, alt: event.target.value } : entry))} />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input type="checkbox" checked={item.enabled !== false} onChange={event => setCategoryShowcase(prev => prev.map((entry, i) => i === index ? { ...entry, enabled: event.target.checked } : entry))} />
                  Show on homepage
                </label>
              </div>
            ))}
          </div>
          <button type="button" onClick={handleSaveCategoryShowcase} disabled={savingCategoryShowcase} style={{ marginTop: '20px' }}>
            {savingCategoryShowcase ? 'Saving…' : 'Save Category Showcase'}
          </button>
          <p style={{ fontSize: '12px', color: '#777', marginTop: '12px' }}>Images are saved as URLs through the CMS API. The backend must support GET/PUT /cms/category-showcase for changes to persist.</p>
        </section>

        <section data-admin-section="hero" className="tpe-admin-hero">
          <style>{`
            .tpe-admin-hero .hero-admin-intro{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;flex-wrap:wrap;margin-bottom:22px}
            .tpe-admin-hero .hero-admin-kicker{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#98734e;font-weight:700}
            .tpe-admin-hero .hero-admin-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
            .tpe-admin-hero .hero-admin-card{min-width:0;border:1px solid #e6dbcd;border-radius:16px;overflow:hidden;background:#fffdf9}
            .tpe-admin-hero .hero-admin-preview{height:170px;background:#f0e8dd;display:grid;place-items:center;overflow:hidden}
            .tpe-admin-hero .hero-admin-preview img,.tpe-admin-hero .hero-admin-preview video{width:100%;height:100%;object-fit:cover;display:block;border-radius:0!important}
            .tpe-admin-hero .hero-admin-empty{font-size:12px;color:#8a7b6b;text-align:center;padding:20px}
            .tpe-admin-hero .hero-admin-body{padding:17px;display:grid;gap:12px}
            .tpe-admin-hero .hero-admin-category{font:500 22px 'Playfair Display',Georgia,serif;color:#302216}
            .tpe-admin-hero .hero-admin-slot{font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:#9b7b59}
            .tpe-admin-hero .hero-admin-body label{display:grid;gap:7px}
            .tpe-admin-hero .hero-admin-body input:not([type=checkbox]){width:100%;min-width:0}
            .tpe-admin-hero .hero-admin-status{display:flex;align-items:center;gap:8px;font-size:12px;color:#62584d}
            .tpe-admin-hero .hero-admin-status input{accent-color:#765333}
            .tpe-admin-hero .hero-admin-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}
            .tpe-admin-hero .hero-admin-note{padding:13px 15px;background:#f5eee4;border:1px solid #e8dac8;border-radius:11px;font-size:12px;line-height:1.65;color:#6e5a45;margin-top:18px}
            @media(max-width:1050px){.tpe-admin-hero .hero-admin-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
            @media(max-width:620px){.tpe-admin-hero .hero-admin-grid{grid-template-columns:1fr}.tpe-admin-hero .hero-admin-preview{height:190px}}
          `}</style>
          <div className="hero-admin-intro">
            <div>
              <span className="hero-admin-kicker">Noorika Jewels · Homepage</span>
              <h2 style={{ margin: '7px 0 8px' }}>Hero Slide Management</h2>
              <p style={{ margin: 0, maxWidth: 680 }}>
                Manage the three homepage hero visuals. The category order is fixed to match the client website.
              </p>
            </div>
            <div style={{ padding: '9px 13px', border: '1px solid #e5d7c5', borderRadius: 999, background: '#f7f0e6', color: '#765333', fontSize: 12, fontWeight: 700 }}>
              3 fixed slides
            </div>
          </div>

          {loadingHeroSlides ? (
            <p>Loading hero slides...</p>
          ) : (
            <>
              <div className="hero-admin-grid">
                {[
                  { category: 'Necklaces', description: 'Slide 1 · Signature jewellery collection' },
                  { category: 'Earrings', description: 'Slide 2 · Everyday and occasion wear' },
                  { category: 'Bangles', description: 'Slide 3 · Classic festive styles' }
                ].map((category, index) => {
                  const slide = heroSlides[index] || { image: '', mediaType: 'image', alt: category.category, enabled: true }
                  return (
                    <article className="hero-admin-card" key={category.category}>
                      <div className="hero-admin-preview">
                        {slide.image ? (
                          slide.mediaType === 'video' ? (
                            <video src={slide.image} muted autoPlay loop playsInline controls />
                          ) : (
                            <img src={slide.image} alt={slide.alt || category.category} />
                          )
                        ) : (
                          <div className="hero-admin-empty">No image set<br />Add a media URL below</div>
                        )}
                      </div>
                      <div className="hero-admin-body">
                        <div>
                          <div className="hero-admin-slot">{category.description}</div>
                          <div className="hero-admin-category">{category.category}</div>
                        </div>
                        <label>
                          Media URL
                          <input
                            type="url"
                            value={slide.image || ''}
                            onChange={e => updateHeroSlide(index, 'image', e.target.value)}
                            placeholder="https://... image or video URL"
                          />
                        </label>
                        <label>
                          Image alt text
                          <input
                            value={slide.alt || ''}
                            onChange={e => updateHeroSlide(index, 'alt', e.target.value)}
                            placeholder={`${category.category} hero image`}
                          />
                        </label>
                        <label className="hero-admin-status">
                          <input
                            type="checkbox"
                            checked={slide.enabled !== false}
                            onChange={e => updateHeroSlide(index, 'enabled', e.target.checked)}
                          />
                          Active on website
                        </label>
                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="hero-admin-note">
                <strong>Important:</strong> This panel currently saves media URLs through the existing CMS API. A real file-upload button needs a backend upload endpoint (for example, Cloudinary) before selecting files from your computer can be supported. Hero headings and CTA links remain controlled by the client UI.
              </div>
              <div className="hero-admin-actions">
                <button type="button" onClick={handleSaveHeroSlides} disabled={savingHeroSlides || loadingHeroSlides}>
                  {savingHeroSlides ? 'Saving slides...' : 'Save Hero Slides'}
                </button>
                <button type="button" onClick={loadHeroSlides} disabled={savingHeroSlides || loadingHeroSlides}>
                  <FiRefreshCw style={{ display: 'inline', marginRight: 6 }} />
                  Refresh
                </button>
              </div>
            </>
          )}
        </section>

        {/* =========================
            Brand Story Image Management
        ========================== */}
        <section data-admin-section="section-images" style={{ marginBottom: '50px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '22px' }}>
            <div>
              <span className="eyebrow">HOMEPAGE CONTENT</span>
              <h2 style={{ margin: '8px 0' }}>Brand Story</h2>
              <p style={{ margin: 0, maxWidth: '680px' }}>Update the image shown in the Brand Story section on your homepage.</p>
            </div>
            <button type="button" onClick={loadSectionImages} disabled={loadingSectionImages}>
              <FiRefreshCw size={13} style={{ marginRight: 7 }} />
              {loadingSectionImages ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <form onSubmit={handleSaveSectionImages}>
            <div style={{ maxWidth: '760px', minWidth: 0 }}>
              <label htmlFor="brandStoryImageUrl" style={{ display: 'block', marginBottom: '9px' }}>Brand Story image URL</label>
              <input
                id="brandStoryImageUrl"
                type="url"
                value={sectionImages.brandStory}
                onChange={e => handleSectionImageChange('brandStory', e.target.value)}
                placeholder="https://example.com/brand-story.jpg"
                style={{ width: '100%', marginBottom: '14px' }}
              />
              <div style={{ maxWidth: '560px', aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: '10px', background: 'linear-gradient(110deg,#eee5d9 8%,#f8f4ed 18%,#eee5d9 33%)', backgroundSize: '200% 100%' }}>
                {sectionImages.brandStory
                  ? <img src={sectionImages.brandStory} alt="Brand Story preview" onError={e => { e.currentTarget.style.visibility = 'hidden' }} onLoad={e => { e.currentTarget.style.visibility = 'visible' }} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#9b704f', fontFamily: 'Playfair Display,serif', letterSpacing: '0.12em' }}>BRAND STORY</div>}
              </div>
              <small style={{ display: 'block', marginTop: '8px' }}>Paste a publicly accessible image URL, then save your changes.</small>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-start', flexWrap: 'wrap', marginTop: '22px' }}>
              <button type="submit" className="button" disabled={savingSectionImages}>
                {savingSectionImages ? 'Saving image…' : 'Save Brand Story Image'}
              </button>
            </div>
          </form>
        </section>

        {/* =========================
            Blog Management
        ========================== */}
        <section data-admin-section="blog"
          style={{
            marginBottom: '50px',
            padding: '28px',
            border: '1px solid #e5e5e5',
            borderRadius: '12px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '20px',
              flexWrap: 'wrap',
              marginBottom: '24px'
            }}
          >
            <div>
              <span className="eyebrow">Website Content</span>
              <h2>Blog Management</h2>
              <p>
                Publish jewellery stories, styling ideas, collection highlights and care guides for Noorika Jewels.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="button"
                onClick={handleAddBlog}
              >
                + Add New Blog
              </button>
              <button
                type="button"
                onClick={loadBlogs}
                disabled={loadingBlogs || savingBlog}
              >
                {loadingBlogs ? 'Loading...' : 'Refresh'}
              </button>
            </div>
          </div>

          {showBlogForm && (
            <form
              onSubmit={handleSaveBlog}
              style={{
                padding: '22px',
                marginBottom: '28px',
                border: '1px solid #e5e5e5',
                borderRadius: '10px',
                background: '#faf9f6'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '15px',
                  marginBottom: '22px',
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <span className="eyebrow">Blog Editor</span>
                  <h3 style={{ margin: '5px 0 0' }}>
                    {editingBlogId ? 'Edit Blog' : 'Add New Blog'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCancelBlog}
                  disabled={savingBlog}
                >
                  Cancel
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '16px'
                }}
              >
                <div>
                  <label htmlFor="blog-title">Title *</label>
                  <input
                    id="blog-title"
                    name="title"
                    value={blogForm.title}
                    onChange={handleBlogTitleChange}
                    placeholder="5 Ways to Style Your Dining Table"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="blog-slug">Slug *</label>
                  <input
                    id="blog-slug"
                    name="slug"
                    value={blogForm.slug}
                    onChange={handleBlogChange}
                    placeholder="5-ways-to-style-your-dining-table"
                    required
                  />
                  <small>Used in the blog URL.</small>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="blog-cover-image">Cover Image URL *</label>
                  <input
                    id="blog-cover-image"
                    name="coverImage"
                    value={blogForm.coverImage}
                    onChange={handleBlogChange}
                    placeholder="https://..."
                    required
                  />
                  {blogForm.coverImage && (
                    <img
                      src={blogForm.coverImage}
                      alt="Blog cover preview"
                      style={{
                        display: 'block',
                        width: '220px',
                        height: '130px',
                        objectFit: 'cover',
                        marginTop: '12px',
                        borderRadius: '8px'
                      }}
                    />
                  )}
                  <small>
                    Use a high-quality landscape image URL. Image upload can be connected to the existing media service next.
                  </small>
                </div>

                <div>
                  <label htmlFor="blog-category">Category *</label>
                  <select
                    id="blog-category"
                    name="category"
                    value={blogForm.category}
                    onChange={handleBlogChange}
                    required
                  >
                    <option>Jewellery Guide</option>
                    <option>Jewellery Trends</option>
                    <option>Bridal Jewellery</option>
                    <option>Styling Tips</option>
                    <option>Jewellery Care</option>
                    <option>Lifestyle</option>
                    <option>Noorika Stories</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="blog-author">Author *</label>
                  <input
                    id="blog-author"
                    name="author"
                    value={blogForm.author}
                    onChange={handleBlogChange}
                    placeholder="Noorika Jewels Editorial"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="blog-date">Publish Date *</label>
                  <input
                    id="blog-date"
                    type="date"
                    name="publishDate"
                    value={blogForm.publishDate}
                    onChange={handleBlogChange}
                    required
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                      marginTop: '28px'
                    }}
                  >
                    <input
                      type="checkbox"
                      name="isPublished"
                      checked={blogForm.isPublished}
                      onChange={handleBlogChange}
                    />
                    Published on website
                  </label>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="blog-excerpt">Short Excerpt *</label>
                  <textarea
                    id="blog-excerpt"
                    name="excerpt"
                    value={blogForm.excerpt}
                    onChange={handleBlogChange}
                    placeholder="A short introduction that appears on the blog card..."
                    rows={3}
                    maxLength={320}
                    required
                  />
                  <small>Keep this concise for the homepage card.</small>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="blog-content">Full Article / Content *</label>
                  <textarea
                    id="blog-content"
                    name="content"
                    value={blogForm.content}
                    onChange={handleBlogChange}
                    placeholder="Write the complete article here..."
                    rows={14}
                    required
                  />
                  <small>
                    For now this accepts plain text. Rich-text formatting can be added without changing the blog data structure.
                  </small>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginTop: '20px'
                }}
              >
                <button
                  type="submit"
                  className="button"
                  disabled={savingBlog}
                >
                  {savingBlog
                    ? 'Saving...'
                    : editingBlogId
                      ? 'Update Blog'
                      : 'Save Blog'}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewBlog(blogForm)}
                  disabled={!blogForm.title || !blogForm.content}
                >
                  Preview
                </button>

                <button
                  type="button"
                  onClick={handleCancelBlog}
                  disabled={savingBlog}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {loadingBlogs ? (
            <p>Loading blogs...</p>
          ) : blogs.length === 0 ? (
            <div
              style={{
                padding: '40px 20px',
                textAlign: 'center',
                border: '1px dashed #d9d3ca',
                borderRadius: '10px'
              }}
            >
              <h3>No blogs yet</h3>
              <p>Create your first blog and publish it to the website.</p>
              <button
                type="button"
                className="button"
                onClick={handleAddBlog}
              >
                + Add New Blog
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {blogs.map(blog => {
                const published = Boolean(blog.isPublished ?? blog.published)

                return (
                  <article
                    key={blog._id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '150px 1fr auto',
                      gap: '18px',
                      alignItems: 'center',
                      padding: '16px',
                      border: '1px solid #e5e5e5',
                      borderRadius: '10px'
                    }}
                  >
                    <div
                      style={{
                        width: '150px',
                        height: '100px',
                        overflow: 'hidden',
                        borderRadius: '8px',
                        background: '#f5f5f5'
                      }}
                    >
                      {blog.coverImage ? (
                        <img
                          src={blog.coverImage}
                          alt={blog.title || 'Blog'}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            height: '100%',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: '12px'
                          }}
                        >
                          No image
                        </div>
                      )}
                    </div>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          marginBottom: '6px'
                        }}
                      >
                        <span className="eyebrow">
                          {blog.category || 'Noorika Stories'}
                        </span>
                        <span
                          style={{
                            padding: '5px 9px',
                            borderRadius: '999px',
                            background: published ? '#edf7ed' : '#f5f5f5',
                            color: published ? '#246b2a' : '#666',
                            fontSize: '12px',
                            fontWeight: 600
                          }}
                        >
                          {published ? 'Published' : 'Draft'}
                        </span>
                      </div>

                      <h3 style={{ margin: '0 0 6px' }}>
                        {blog.title}
                      </h3>

                      <p style={{ margin: '0 0 7px' }}>
                        {blog.excerpt || 'No excerpt added.'}
                      </p>

                      <small>
                        By {blog.author || 'Noorika Jewels Editorial'} · {formatBlogDate(blog.publishDate)}
                      </small>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                        justifyContent: 'flex-end'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handlePreviewBlog(blog)}
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditBlog(blog)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlog(blog)}
                      >
                        {published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlog(blog)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {previewBlog && (
            <div
              role="dialog"
              aria-modal="true"
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1200,
                background: 'rgba(0,0,0,.5)',
                padding: '24px',
                overflowY: 'auto'
              }}
              onClick={() => setPreviewBlog(null)}
            >
              <article
                style={{
                  maxWidth: '900px',
                  margin: '30px auto',
                  background: '#fff',
                  padding: '32px',
                  borderRadius: '14px'
                }}
                onClick={e => e.stopPropagation()}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '15px',
                    alignItems: 'flex-start',
                    marginBottom: '22px'
                  }}
                >
                  <div>
                    <span className="eyebrow">
                      {previewBlog.category || 'Noorika Stories'}
                    </span>
                    <h2 style={{ margin: '7px 0' }}>
                      {previewBlog.title}
                    </h2>
                    <small>
                      By {previewBlog.author || 'Noorika Jewels Editorial'} · {formatBlogDate(previewBlog.publishDate)}
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewBlog(null)}
                  >
                    Close
                  </button>
                </div>

                {previewBlog.coverImage && (
                  <img
                    src={previewBlog.coverImage}
                    alt={previewBlog.title || 'Blog cover'}
                    style={{
                      width: '100%',
                      maxHeight: '480px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                      marginBottom: '24px'
                    }}
                  />
                )}

                {previewBlog.excerpt && (
                  <p style={{ fontSize: '18px', lineHeight: 1.6 }}>
                    {previewBlog.excerpt}
                  </p>
                )}

                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.8
                  }}
                >
                  {previewBlog.content}
                </div>
              </article>
            </div>
          )}
        </section>

        {/* =========================
            Add / Edit Product Form
        ========================== */}
        {showForm && (
          <section
            style={{
              marginBottom: '50px',
              padding: '28px',
              border: '1px solid #e5e5e5',
              borderRadius: '12px'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '24px',
                gap: '20px'
              }}
            >
              <div>
                <span className="eyebrow">
                  Products
                </span>

                <h2>
                  {editingId
                    ? 'Edit Product'
                    : 'Add Product'}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCancel}
                style={{
                  padding: '8px 14px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="checkout-form"
            >

              {/* Product Name */}
              <label>
                Product Name *
              </label>

              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Example: Oud Rose Eau de Parfum"
                required
              />

              {/* Slug */}
              <label>
                Slug *
              </label>

              <input
                name="slug"
                value={form.slug}
                onChange={handleChange}
                placeholder="gold-plated-temple-necklace"
                required
              />

              {/* Category */}
              <label>
                Category *
              </label>

              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="">
                  Select Category
                </option>
                <option value="Necklaces">Necklaces</option>
                <option value="Earrings">Earrings</option>
                <option value="Bangles">Bangles</option>
                <option value="Mangalsutras">Mangalsutras</option>
                <option value="Rings">Rings</option>
                <option value="Bracelets">Bracelets</option>
              </select>

              {/* MRP */}
              <label>
                MRP / Original Price (₹ INR) *
              </label>

              <input
                name="mrp"
                value={form.mrp}
                onChange={handleChange}
                type="number"
                min="0"
                step="0.01"
                placeholder="450.00"
                required
              />

              <small>
                This price will appear crossed out only when it is higher than the selling price.
              </small>

              {/* Selling Price */}
              <label>
                Selling Price (₹ INR) *
              </label>

              <input
                name="price"
                value={form.price}
                onChange={handleChange}
                type="number"
                min="0"
                step="0.01"
                placeholder="249.00"
                required
              />

              <small>
                Enter the amount in Indian Rupees (INR). Only the numeric amount is saved.
              </small>

              {/* Stock */}
              <label>
                Stock
              </label>

              <input
                name="stock"
                value={form.stock}
                onChange={handleChange}
                type="number"
                min="0"
                step="1"
                placeholder="20"
              />

              {/* Velocity Shipping Package Details */}
              <div
                style={{
                  marginTop: '18px',
                  marginBottom: '18px',
                  padding: '18px',
                  border: '1px solid #e5e5e5',
                  borderRadius: '10px',
                  background: '#faf9f6'
                }}
              >
                <h3 style={{ margin: '0 0 6px' }}>Shipping Package Details</h3>
                <p style={{ margin: '0 0 16px', color: '#666', fontSize: '13px' }}>
                  Required for Velocity Shipping. Weight in kg and dimensions in cm.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                  <div><label htmlFor="product-weight">Weight (kg) *</label><input id="product-weight" type="number" name="weight" value={form.shipping.weight} onChange={handleShippingChange} placeholder="Example: 2.5" min="0.001" step="0.001" required /></div>
                  <div><label htmlFor="product-length">Length (cm) *</label><input id="product-length" type="number" name="length" value={form.shipping.length} onChange={handleShippingChange} placeholder="Example: 35" min="0.1" step="0.1" required /></div>
                  <div><label htmlFor="product-breadth">Breadth (cm) *</label><input id="product-breadth" type="number" name="breadth" value={form.shipping.breadth} onChange={handleShippingChange} placeholder="Example: 30" min="0.1" step="0.1" required /></div>
                  <div><label htmlFor="product-height">Height (cm) *</label><input id="product-height" type="number" name="height" value={form.shipping.height} onChange={handleShippingChange} placeholder="Example: 15" min="0.1" step="0.1" required /></div>
                </div>
              </div>

              {/* Product Description */}
              <label>
                Product Description *
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Write the main product description..."
                rows={6}
                required
              />

              {/* Product Details & Care */}
              <label>
                Product Details & Care
              </label>

              <textarea
                name="productDetails"
                value={form.productDetails}
                onChange={handleChange}
                placeholder="Material, size, dimensions, care instructions, what's included, etc."
                rows={6}
              />

              {/* Shipping & Payment */}
              <label>
                Shipping & Payment
              </label>

              <textarea
                name="shippingPayment"
                value={form.shippingPayment}
                onChange={handleChange}
                placeholder="Delivery time, shipping charges, payment information, etc."
                rows={5}
              />

              {/* Return & Exchange */}
              <label>
                Return & Exchange
              </label>

              <textarea
                name="returnExchange"
                value={form.returnExchange}
                onChange={handleChange}
                placeholder="Return window, exchange conditions and process..."
                rows={5}
              />

              {/* Multiple Product Images */}
              <label>
                Product Images *
              </label>

              <div
                style={{
                  display: 'grid',
                  gap: '10px'
                }}
              >
                {form.images.map((image, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'center'
                    }}
                  >
                    <input
                      value={image}
                      onChange={e =>
                        handleImageChange(index, e.target.value)
                      }
                      placeholder={`Image URL ${index + 1}`}
                      style={{ flex: 1 }}
                    />

                    <button
                      type="button"
                      onClick={() => removeImageField(index)}
                      disabled={form.images.length === 1}
                      title="Remove image"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addImageField}
                style={{
                  marginTop: '8px',
                  width: 'fit-content'
                }}
              >
                + Add Another Image
              </button>

              <small>
                Add as many product images as needed. The first image is used as the main product image.
              </small>

              {/* Buttons */}
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginTop: '10px'
                }}
              >
                <button
                  type="submit"
                  className="button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Product'
                      : 'Add Product'}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>

            </form>
          </section>
        )}

        {/* =========================
            Order Management
        ========================== */}
        <section data-admin-section="orders" style={{ marginBottom: '50px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              gap: '20px',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <span className="eyebrow">Sales</span>
              <h2>Customer Orders</h2>
              <p>View incoming orders and update their status.</p>
            </div>

            <button
              type="button"
              onClick={loadOrders}
              disabled={loadingOrders}
            >
              {loadingOrders ? 'Loading...' : 'Refresh Orders'}
            </button>
          </div>

          {loadingOrders && <p>Loading customer orders...</p>}

          {!loadingOrders && orders.length === 0 && (
            <div
              style={{
                padding: '40px 20px',
                textAlign: 'center',
                border: '1px solid #e5e5e5',
                borderRadius: '12px'
              }}
            >
              <h3>No orders yet</h3>
              <p>Customer orders will appear here after checkout.</p>
            </div>
          )}

          {!loadingOrders && orders.length > 0 && (
            <div style={{ display: 'grid', gap: '14px' }}>
              {orders.map(order => (
                <div
                  key={order._id}
                  style={{
                    border: '1px solid #e5e5e5',
                    borderRadius: '12px',
                    padding: '18px',
                    display: 'grid',
                    gap: '14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <strong>
                        Order #{String(order._id).slice(-8).toUpperCase()}
                      </strong>
                      <p style={{ margin: '6px 0 0' }}>
                        {orderCustomer(order)} · {orderEmail(order)}
                      </p>
                      <small>
                        {formatDate(order.createdAt)}
                      </small>
                    </div>

                    <strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(order.total || 0))}</strong>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                      gap: '10px'
                    }}
                  >
                    <div>
                      <small>Payment</small>
                      <div>
                        {order.paymentStatus || 'pending'}
                      </div>
                    </div>

                    <div>
                      <small>Items</small>
                      <div>
                        {order.items?.reduce(
                          (sum, item) => sum + Number(item.quantity || 0),
                          0
                        ) || 0}
                      </div>
                    </div>

                    <div>
                      <small>Phone</small>
                      <div>{orderPhone(order)}</div>
                    </div>

                    <div>
                      <small>Status</small>
                      <select
                        value={order.status || 'pending'}
                        disabled={updatingOrderId === order._id}
                        onChange={e =>
                          handleOrderStatus(order._id, e.target.value)
                        }
                      >
                        {statusOptions.map(status => (
                          <option key={status} value={status}>
                            {statusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(order)
                        setCourierName(order.courierName || '')
                        setTrackingNumber(order.trackingNumber || '')
                      }}
                    >
                      Details
                    </button>
                    <button type="button" onClick={() => printOrderInvoice(order)}>
                      <FiExternalLink style={{ marginRight: 6 }} />
                      Print / Download Invoice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedOrder && (
            <div
              role="dialog"
              aria-modal="true"
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,.45)',
                zIndex: 1000,
                padding: '24px',
                overflowY: 'auto'
              }}
              onClick={() => setSelectedOrder(null)}
            >
              <div
                style={{
                  maxWidth: '760px',
                  margin: '30px auto',
                  background: '#fff',
                  borderRadius: '14px',
                  padding: '28px',
                  boxShadow: '0 20px 60px rgba(0,0,0,.18)'
                }}
                onClick={e => e.stopPropagation()}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '20px',
                    marginBottom: '24px'
                  }}
                >
                  <div>
                    <span className="eyebrow">Order details</span>
                    <h2 style={{ marginBottom: '6px' }}>
                      #{String(selectedOrder._id).slice(-8).toUpperCase()}
                    </h2>
                    <small>{formatDate(selectedOrder.createdAt)}</small>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                  >
                    Close
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gap: '18px'
                  }}
                >
                  <div>
                    <h3>Customer</h3>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Name:</strong> {orderCustomer(selectedOrder)}
                    </p>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Email:</strong> {orderEmail(selectedOrder)}
                    </p>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Phone:</strong> {orderPhone(selectedOrder)}
                    </p>
                  </div>

                  <div>
                    <h3>Shipping Address</h3>
                    <p style={{ margin: '6px 0' }}>
                      {selectedOrder.shippingAddress?.address || '—'}
                    </p>
                    <p style={{ margin: '6px 0' }}>
                      {selectedOrder.shippingAddress?.city || '—'},
                      {' '}
                      {selectedOrder.shippingAddress?.state || '—'}
                      {' '}
                      {selectedOrder.shippingAddress?.pin || '—'}
                    </p>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <button type="button" onClick={() => printOrderInvoice(selectedOrder)}>
                      Print / Download Invoice
                    </button>
                  </div>
                  <div>
                    <h3>Products</h3>
                    <div style={{ display: 'grid', gap: '10px' }}>
                      {selectedOrder.items?.map((item, index) => (
                        <div
                          key={`${item.product}-${index}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '16px',
                            borderBottom: '1px solid #eee',
                            paddingBottom: '10px'
                          }}
                        >
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <strong>
                            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(item.price || 0) * Number(item.quantity || 0))}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3>Payment</h3>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Status:</strong>{' '}
                      {selectedOrder.paymentStatus || 'pending'}
                    </p>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Provider:</strong>{' '}
                      {selectedOrder.paymentProvider || '—'}
                    </p>
                    <p style={{ margin: '6px 0', wordBreak: 'break-all' }}>
                      <strong>Razorpay Order ID:</strong>{' '}
                      {selectedOrder.razorpayOrderId || '—'}
                    </p>
                    <p style={{ margin: '6px 0', wordBreak: 'break-all' }}>
                      <strong>Razorpay Payment ID:</strong>{' '}
                      {selectedOrder.razorpayPaymentId || '—'}
                    </p>
                  </div>

                  <div>
                    <h3>Order Total</h3>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Subtotal:</strong> {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(selectedOrder.subtotal || 0))}
                    </p>
                    <p style={{ margin: '6px 0' }}>
                      <strong>Shipping:</strong> {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(selectedOrder.shippingFee || 0))}
                    </p>
                    <p style={{ margin: '6px 0', fontSize: '18px' }}>
                      <strong>Total:</strong> {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(selectedOrder.total || 0))}
                    </p>
                  </div>

                  <div>
                    <h3>Delivery & Status</h3>

                    <label style={{ display: 'block', marginBottom: '6px' }}>
                      Courier Name
                    </label>
                    <input
                      value={courierName}
                      onChange={e => setCourierName(e.target.value)}
                      placeholder="Example: Delhivery"
                      style={{ width: '100%', marginBottom: '14px' }}
                    />

                    <label style={{ display: 'block', marginBottom: '6px' }}>
                      Tracking Number
                    </label>
                    <input
                      value={trackingNumber}
                      onChange={e => setTrackingNumber(e.target.value)}
                      placeholder="Example: DL123456789"
                      style={{ width: '100%', marginBottom: '14px' }}
                    />

                    <label style={{ display: 'block', marginBottom: '6px' }}>
                      Order Status
                    </label>
                    <select
                      value={selectedOrder.status || 'pending'}
                      disabled={updatingOrderId === selectedOrder._id}
                      onChange={e =>
                        handleOrderStatus(
                          selectedOrder._id,
                          e.target.value,
                          courierName,
                          trackingNumber
                        )
                      }
                    >
                      {statusOptions.map(status => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>

                    {(selectedOrder.courierName || selectedOrder.trackingNumber) && (
                      <div style={{ marginTop: '14px', padding: '12px', background: '#f7f7f7', borderRadius: '8px' }}>
                        <small>Current delivery details</small>
                        <p style={{ margin: '6px 0' }}>
                          <strong>Courier:</strong> {selectedOrder.courierName || '—'}
                        </p>
                        <p style={{ margin: 0 }}>
                          <strong>Tracking:</strong> {selectedOrder.trackingNumber || '—'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* =========================
            Product Management
        ========================== */}
        <section data-admin-section="products">

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              gap: '20px',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <span className="eyebrow">
                Inventory
              </span>

              <h2>
                Products
              </h2>
            </div>

            <div className="product-header-actions">
              <button
                type="button"
                className="product-add-btn"
                onClick={handleAddProduct}
              >
                <FiPlus size={15} strokeWidth={2} />
                <span>Add Product</span>
              </button>

              <button
                type="button"
                className="product-refresh-btn"
                onClick={loadProducts}
                disabled={loadingProducts}
              >
                <FiRefreshCw
                  size={14}
                  strokeWidth={1.9}
                  className={loadingProducts ? 'is-spinning' : ''}
                />
                <span>{loadingProducts ? 'Loading...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Loading */}
          {loadingProducts && (
            <p>
              Loading products...
            </p>
          )}

          {/* Empty State */}
          {!loadingProducts &&
            products.length === 0 && (
              <div
                style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  border: '1px solid #e5e5e5',
                  borderRadius: '12px'
                }}
              >
                <h3>
                  No products yet
                </h3>

                <p>
                  Add your first product to
                  start selling.
                </p>

                <button
                  type="button"
                  className="button"
                  onClick={handleAddProduct}
                >
                  + Add Product
                </button>
              </div>
            )}

          {/* Product List */}
          {!loadingProducts &&
            products.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gap: '16px'
                }}
              >
                {products.map(product => (
                  <div
                    key={product._id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        '90px 1fr auto',
                      gap: '20px',
                      alignItems: 'center',
                      padding: '18px',
                      border:
                        '1px solid #e5e5e5',
                      borderRadius: '12px'
                    }}
                  >

                    {/* Product Image */}
                    <div
                      style={{
                        width: '90px',
                        height: '90px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        background: '#f5f5f5'
                      }}
                    >
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            height: '100%',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: '12px'
                          }}
                        >
                          No image
                        </div>
                      )}
                    </div>

                    {/* Product Information */}
                    <div>
                      <h3
                        style={{
                          margin:
                            '0 0 6px'
                        }}
                      >
                        {product.name}
                      </h3>

                      <p
                        style={{
                          margin:
                            '0 0 6px'
                        }}
                      >
                        {product.category}
                      </p>

                      <div>
                        <strong>
                          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(product.price || 0))}
                        </strong>

                        {Number(product.mrp ?? product.compareAtPrice ?? 0) > Number(product.price || 0) && (
                          <del style={{ marginLeft: '10px' }}>
                            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(product.mrp ?? product.compareAtPrice))}
                          </del>
                        )}

                        <span
                          style={{
                            marginLeft: '15px'
                          }}
                        >
                          Stock:{' '}
                          {product.stock ?? 0}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleEditProduct(
                            product
                          )
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleArchive(
                            product
                          )
                        }
                      >
                        Archive
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}

        </section>

          </div>
        </div>
      </div>
    </main>
  )
}