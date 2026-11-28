/*
INDEX.HTML PERFORMANCE HEAD (add inside public/index.html <head> if not already present)
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://res.cloudinary.com" crossorigin>
<link rel="preconnect" href="https://images.unsplash.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap">
*/

// ============================================================
// IMPORTS
// ============================================================

import React, { useEffect, useRef, useState } from 'react'

import {
  BrowserRouter,
  Link,
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom'

import {
  ArrowRight,
  ChevronDown,
  SlidersHorizontal,
  ArrowUpDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
  Star,
  Minus,
  Plus,
  Check,
  Mail,
  MessageCircle,
  MapPin,
  PhoneCall,

  // Trust / Service section icons
  Gem,
  Truck,
  Package,
  ShieldCheck
} from 'lucide-react'

// Instagram icon
import { FaInstagram, FaWhatsapp } from 'react-icons/fa'

import './styles.css'

// API
import { apiRequest, productService, orderService, reviewService, cmsService, newsletterService, contactService } from './services/api'

// Authentication / Context
import {
  AuthProvider,
  useAuth
} from './context/AuthContext'

// Store / Context
import {
  StoreProvider,
  useStore
} from './context/StoreContext'

// Admin page is code-split so storefront visitors do not download the admin bundle.
const Admin = React.lazy(() => import('./pages/Admin'))

// Product data
import {
  images,
  products
} from './data/products'

// Currency formatter — Noorika Jewels India storefront
const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
}).format(Number(value) || 0)


// India mobile number helper:
// The checkout displays +91 separately and stores/submits only 10 national digits.
const normalizeIndiaPhone = value => {
  let digits = String(value || '').replace(/\D/g, '')

  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }

  return digits.slice(0, 10)
}


// ============================================================
// IMAGE URLs
// ============================================================

const logoUrl = '/logo.png'
const heroImage = '/perfume-ritual.png'
const tableImage = '/woodistry-images/hero-dining.png'

const defaultHeroSlides = [
  {
    image: '/woodistry-images/hero-living.png',
    alt: 'Sunlit living room with warm contemporary furniture'
  },
  {
    image: '/woodistry-images/hero-dining.png',
    alt: 'Premium dining room with a solid wood dining table'
  },
  {
    image: '/woodistry-images/hero-bedroom.png',
    alt: 'Calm luxury bedroom with natural wood furniture'
  }
]

const woodistrySampleProducts = [
  { name: 'Oak Lounge Chair', material: 'Oak & linen', price: '$64,900', image: '' },
  { name: 'Walnut Dining Table', material: 'Solid walnut', price: '$108,500', image: '' },
  { name: 'Ridgewood Sofa', material: 'Belgian linen', price: '$154,900', image: '' },
  { name: 'Mason Coffee Table', material: 'Natural oak', price: '$48,900', image: '' },
  { name: 'Edison Sideboard', material: 'American walnut', price: '$89,900', image: '' }
]

const woodistrySpaces = [
  { name: 'Living Room', image: '/woodistry-images/space-living-room.png', query: 'living-room' },
  { name: 'Dining', image: '/woodistry-images/space-dining.png', query: 'dining' },
  { name: 'Bedroom', image: '/woodistry-images/space-bedroom.png', query: 'bedroom' },
  { name: 'Storage', image: '/woodistry-images/space-storage.png', query: 'storage' }
]


// ============================================================
// NOORIKA IMAGE — BRAND SHIMMER WHILE LOADING
// ============================================================
// Shared URL normalizer for images returned by Admin/CMS APIs.
// Supports URL strings, Cloudinary objects, arrays and nested image objects.
const noorikaLoadedHeroImageUrls = new Set()

function normalizeNoorikaImageSource(source) {
  if (!source) return ''
  if (typeof source === 'string') return source.trim()
  if (Array.isArray(source)) {
    for (const item of source) {
      const url = normalizeNoorikaImageSource(item)
      if (url) return url
    }
    return ''
  }
  if (typeof source === 'object') {
    const direct =
      source.secure_url || source.url || source.src ||
      source.imageUrl || source.image_url || source.publicUrl ||
      source.thumbnailUrl || source.path
    if (typeof direct === 'string' && direct.trim()) return direct.trim()

    // Some APIs return { image: { url: ... } } or { file: { ... } }.
    return normalizeNoorikaImageSource(
      source.image || source.file || source.media || source.asset || source.value
    )
  }
  return ''
}

const mapHeroSlides = raw =>
  Array.isArray(raw)
    ? raw
        .filter(item => item?.enabled !== false && normalizeNoorikaImageSource(item.image || item.imageUrl || item.url || item.media))
        .map((item, index) => ({
          image: normalizeNoorikaImageSource(item.image || item.imageUrl || item.url || item.media),
          alt: item.alt || item.title || `Noorika jewellery collection ${index + 1}`,
          eyebrow: item.eyebrow || 'THE NOORIKA EDIT',
          title: item.title ? <>{item.title}</> : <>Timeless<br/>Elegance</>,
          copy: item.description || 'Jewellery that celebrates your unique story.',
          link: item.link || '/shop',
          cta: item.buttonText || 'SHOP NOW'
        }))
    : []

// ============================================================
// IMAGE OPTIMIZATION HELPERS
// Cloudinary: automatic modern format + quality + width limit
// Unsplash: automatic format + quality + responsive width
// ============================================================
const isOptimizableImage = url =>
  typeof url === 'string' &&
  ((url.includes('res.cloudinary.com/') && url.includes('/upload/')) ||
    url.includes('images.unsplash.com'))

function optimizeImageUrl(url, width = 800) {
  if (!url || typeof url !== 'string') return url
  if (url.startsWith('data:') || url.startsWith('blob:')) return url

  if (url.includes('res.cloudinary.com/') && url.includes('/upload/')) {
    const uploadMatch = url.match(/\/upload\/([^/]*)\//)
    const transformations = uploadMatch?.[1] || ''
    if (/\bf_auto\b/.test(transformations) && /\bq_auto\b/.test(transformations) && /\bw_\d+\b/.test(transformations)) {
      return url
    }
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`)
  }

  if (url.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(url)
      parsed.searchParams.set('auto', 'format')
      parsed.searchParams.set('q', '70')
      parsed.searchParams.set('w', String(width))
      return parsed.toString()
    } catch {
      return url
    }
  }

  return url
}

function buildSrcSet(url, baseWidth = 600) {
  if (!isOptimizableImage(url)) return undefined
  const widths = [...new Set([Math.max(200, Math.round(baseWidth / 2)), baseWidth, baseWidth * 2])]
  return widths.map(width => `${optimizeImageUrl(url, width)} ${width}w`).join(', ')
}

function NoorikaImage({
  src,
  alt = '',
  className = '',
  imageClassName = '',
  loading = 'lazy',
  priority = false,
  width = 800,
  sizes = '100vw',
  responsive = true
}) {
  const imageUrl = normalizeNoorikaImageSource(src)
  const optimizedUrl = optimizeImageUrl(imageUrl, width)
  const srcSet = responsive ? buildSrcSet(imageUrl, width) : undefined
  const imgRef = useRef(null)
  const [loaded, setLoaded] = useState(() =>
    Boolean(imageUrl && noorikaLoadedHeroImageUrls.has(imageUrl))
  )
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      noorikaLoadedHeroImageUrls.add(imageUrl)
      setLoaded(true)
    } else {
      setLoaded(Boolean(imageUrl && noorikaLoadedHeroImageUrls.has(imageUrl)))
    }
  }, [imageUrl])

  return (
    <span
      className={`woodistry-image-shell${loaded ? ' is-loaded' : ''}${failed ? ' has-error' : ''} ${className}`.trim()}
      aria-busy={!loaded && !failed}
    >
      {!loaded && !failed && imageUrl && (
        <span className="woodistry-image-shimmer" aria-hidden="true">
          <span className="woodistry-shimmer-wordmark">NOORIKA</span>
        </span>
      )}
      {imageUrl && !failed && (
        <img
          ref={imgRef}
          src={optimizedUrl}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          loading={priority ? 'eager' : loading}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => {
            noorikaLoadedHeroImageUrls.add(imageUrl)
            setLoaded(true)
          }}
          onError={() => setFailed(true)}
          className={`woodistry-image-content${loaded ? ' is-visible' : ''} ${imageClassName}`.trim()}
        />
      )}
      {(!imageUrl || failed) && (
        <span className="woodistry-image-shimmer woodistry-image-fallback" aria-label="NOORIKA image unavailable">
          <span className="woodistry-shimmer-wordmark">NOORIKA</span>
        </span>
      )}
    </span>
  )
}

// ============================================================
// NOORIKA HEADER + DYNAMIC PRODUCT MEGA MENU
// ============================================================

const megaMenuProductImage = product => {
  if (!product) return ''
  const candidates = [
    product.image,
    product.imageUrl,
    product.thumbnail,
    product.mainImage,
    product.featuredImage,
    product.images?.[0],
    product.gallery?.[0],
    product.media?.[0]
  ]
  const image = candidates.find(value => typeof value === 'string' && value.trim())
    || candidates.find(value => value && typeof value === 'object')
  if (typeof image === 'string') return image.trim()
  if (image && typeof image === 'object') {
    return image.url || image.secure_url || image.src || image.imageUrl || ''
  }
  return ''
}

const chooseMegaMenuProduct = (items, previousProduct) => {
  const available = (Array.isArray(items) ? items : []).filter(
    product => megaMenuProductImage(product)
  )
  if (!available.length) return null

  const previousId = previousProduct?.id || previousProduct?._id || previousProduct?.slug
  const alternatives = available.filter(product =>
    String(product.id || product._id || product.slug) !== String(previousId)
  )
  const pool = alternatives.length ? alternatives : available
  return pool[Math.floor(Math.random() * pool.length)]
}

function MegaMenuImage({ src, fallbackSrc, alt }) {
  const [imageSrc, setImageSrc] = useState(src || fallbackSrc)

  useEffect(() => {
    setImageSrc(src || fallbackSrc)
  }, [src, fallbackSrc])

  return (
    <img
      className="wood-mega-feature-image"
      src={imageSrc || fallbackSrc}
      alt={alt || ''}
      loading="eager"
      onError={() => {
        if (fallbackSrc && imageSrc !== fallbackSrc) setImageSrc(fallbackSrc)
      }}
    />
  )
}


function Header() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [announcementText, setAnnouncementText] = useState('Complimentary shipping on orders above ₹999')
  const [announcementEnabled, setAnnouncementEnabled] = useState(true)
  const { user } = useAuth()
  const { count, wish = [] } = useStore()
  const wishlistCount = Array.isArray(wish) ? wish.length : 0
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let cancelled = false
    async function loadAnnouncement() {
      try {
        const result = await apiRequest('/cms/announcement')
        const data = result?.data || result?.announcement || result || {}
        if (cancelled) return
        if (data?.text || data?.message) setAnnouncementText(data.text || data.message)
        if (data?.enabled !== undefined) setAnnouncementEnabled(Boolean(data.enabled))
      } catch (error) {
        console.error('Announcement load error:', error)
      }
    }
    loadAnnouncement()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    setOpen(false)
    setMenuOpen(false)
  }, [location.pathname, location.search])

  const collections = [
    ['Necklaces', '/shop?category=Necklaces'],
    ['Earrings', '/shop?category=Earrings'],
    ['Bracelets', '/shop?category=Bracelets'],
    ['Bangles', '/shop?category=Bangles'],
    ['Rings', '/shop?category=Rings'],
    ['Mangalsutras', '/shop?category=Mangalsutras']
  ]



  const closeMenu = () => {
    setOpen(false)
    setMenuOpen(false)
  }

  // Keep the page still while the mobile navigation drawer is open.
  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleEscape = event => {
      if (event.key === 'Escape') closeMenu()
    }

    window.addEventListener('keydown', handleEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <>
      <style>{`
        .noorika-announcement{height:29px;display:flex;align-items:center;justify-content:center;padding:0 14px;background:#171717;color:#e8c58f;font:500 10px/1.2 Arial,sans-serif;letter-spacing:.08em;text-align:center}
        .noorika-header{position:sticky;top:0;z-index:1200;background:#fbf8f3;border-bottom:1px solid #eee6dc;color:#241e19}
        .noorika-mainbar{height:76px;padding:0 clamp(20px,5.2vw,82px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:24px}
        .noorika-brand{display:flex;align-items:center;justify-self:start;text-decoration:none;line-height:1}
        .noorika-brand img{display:block;width:150px;max-width:100%;height:52px;object-fit:contain;object-position:left center}
        .noorika-primary-links{display:flex;align-items:center;justify-content:center;gap:clamp(18px,2.5vw,42px)}
        .noorika-primary-links a,.noorika-primary-links button{border:0;background:none;padding:10px 0;color:#29231e;text-decoration:none;font:500 11px Arial,sans-serif;cursor:pointer;white-space:nowrap}
        .noorika-primary-links a:hover,.noorika-primary-links button:hover{color:#a77b43}
        .noorika-actions{display:flex;align-items:center;justify-content:flex-end;gap:17px}
        .noorika-actions button{position:relative;display:grid;place-items:center;width:27px;height:34px;border:0;background:transparent;color:#29231e;cursor:pointer}
        .noorika-actions button:hover{color:#a77b43}
        .noorika-actions .noorika-count{position:absolute;top:0;right:-5px;display:grid;place-items:center;min-width:15px;height:15px;padding:0 3px;border-radius:50%;background:#171717;color:white;font:9px Arial}
        .noorika-actions .noorika-wishlist-count{top:0;right:-5px;background:#a77b43;color:#fff}
        .noorika-collection-panel{
          position:absolute;z-index:10;top:calc(100% + 1px);left:0;right:0;
          display:grid;grid-template-columns:minmax(230px,.82fr) minmax(0,2fr);
          gap:clamp(28px,5vw,76px);padding:38px clamp(28px,9vw,138px) 42px;
          background:rgba(251,248,243,.98);backdrop-filter:blur(16px);
          border-top:1px solid #eee5da;border-bottom:1px solid #dfd1c0;
          box-shadow:0 24px 55px rgba(47,34,22,.13);
          animation:noorika-mega-enter .24s cubic-bezier(.2,.75,.25,1) both;
        }
        .noorika-collection-panel:before{
          content:'';position:absolute;top:0;left:clamp(28px,9vw,138px);
          width:48px;height:2px;background:#b18a58;
        }
        .noorika-collection-panel>div:first-child{
          display:flex;flex-direction:column;justify-content:center;
          padding:4px 28px 4px 0;border-right:1px solid #e8ded2;
        }
        .noorika-collection-panel>div:first-child:before{
          content:'THE NOORIKA EDIT';display:block;margin-bottom:13px;
          color:#a17b51;font:600 9px/1 Arial,sans-serif;letter-spacing:.28em;
        }
        .noorika-collection-panel h3{
          margin:0 0 11px;color:#2d241d;
          font:400 clamp(25px,2.3vw,34px)/1.08 Georgia,serif;letter-spacing:-.035em;
        }
        .noorika-collection-panel p{
          max-width:260px;margin:0;color:#817469;
          font:12px/1.8 Arial,sans-serif;
        }
        .noorika-collection-links{
          display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
          align-content:center;gap:0 28px;
        }
        .noorika-collection-links a{
          position:relative;display:flex;align-items:center;justify-content:space-between;
          min-height:58px;padding:12px 2px;border-bottom:1px solid #e9dfd3;
          color:#3a3028;text-decoration:none;
          font:400 16px/1.2 Georgia,serif;transition:color .2s ease,padding .2s ease;
        }
        .noorika-collection-links a:after{
          content:'';position:absolute;left:0;bottom:-1px;width:0;height:1px;
          background:#b18a58;transition:width .25s ease;
        }
        .noorika-collection-links a svg{
          flex:0 0 auto;color:#a88a68;opacity:.55;
          transform:translateX(-4px);transition:opacity .2s ease,transform .2s ease;
        }
        .noorika-collection-links a:hover{
          color:#9b7040;padding-left:7px;
        }
        .noorika-collection-links a:hover:after{width:100%}
        .noorika-collection-links a:hover svg{opacity:1;transform:translateX(0)}
        .noorika-primary-links button[aria-expanded="true"]{color:#9b7040}
        @keyframes noorika-mega-enter{
          from{opacity:0;transform:translateY(8px)}
          to{opacity:1;transform:translateY(0)}
        }
        .noorika-mobile-trigger{display:none}
        .noorika-search-panel{position:absolute;z-index:20;top:100%;right:5%;display:flex;align-items:center;gap:12px;width:min(520px,90vw);padding:14px 16px;background:#fff;border:1px solid #e9dfd3;box-shadow:0 15px 35px #21170f18}
        .noorika-search-panel input{flex:1;min-width:0;border:0;outline:0;color:#28231f;font:13px Arial}
        .noorika-search-panel button{border:0;background:none;color:#29231e;cursor:pointer}
        @media(max-width:900px){.noorika-collection-panel{padding:30px 28px;gap:26px}.noorika-collection-links{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}.noorika-collection-panel>div:first-child{padding-right:20px}.noorika-mainbar{grid-template-columns:1fr auto 1fr;padding:0 20px}.noorika-primary-links{gap:16px}.noorika-primary-links a,.noorika-primary-links button{font-size:10px}}
        @media(max-width:700px){
          .noorika-announcement{height:27px;font-size:9px}
          .noorika-mainbar{height:68px;grid-template-columns:40px 1fr auto;padding:0 14px;gap:8px}
          .noorika-mobile-trigger{display:grid;place-items:center;width:36px;height:36px;border:1px solid #e6dbce;border-radius:50%;background:transparent;color:#2b241e}
          .noorika-brand{justify-self:center;align-items:center}
          .noorika-brand img{width:132px;height:46px;object-position:center}
          .noorika-primary-links{display:none}
          .noorika-actions{gap:7px}
          .noorika-actions button{width:29px}
          .noorika-collection-panel{display:none}
        }

        /* NOORIKA PREMIUM MOBILE NAVIGATION DRAWER */
        .noorika-mobile-drawer-layer{
          position:fixed;inset:0;z-index:1500;visibility:hidden;
          pointer-events:none;transition:visibility .38s ease;
        }
        .noorika-mobile-drawer-layer.is-open{
          visibility:visible;pointer-events:auto;
        }
        .noorika-drawer-backdrop{
          position:absolute;inset:0;width:100%;height:100%;padding:0;
          border:0;background:rgba(25,20,16,.48);
          opacity:0;cursor:pointer;
          transition:opacity .38s ease;
          -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);
        }
        .noorika-mobile-drawer-layer.is-open .noorika-drawer-backdrop{opacity:1}
        .noorika-mobile-drawer{
          position:absolute;top:0;left:0;bottom:0;
          display:flex;flex-direction:column;
          width:min(88vw,390px);height:100%;height:100dvh;
          overflow:hidden;background:#fbf8f3;color:#2b241e;
          border-right:1px solid rgba(177,138,88,.22);
          box-shadow:18px 0 55px rgba(24,18,12,.16);
          transform:translate3d(-102%,0,0);
          transition:transform .42s cubic-bezier(.22,.75,.25,1);
          will-change:transform;
        }
        .noorika-mobile-drawer-layer.is-open .noorika-mobile-drawer{
          transform:translate3d(0,0,0);
        }
        .noorika-drawer-header{
          flex:0 0 auto;min-height:82px;padding:12px 21px;
          display:flex;align-items:center;justify-content:space-between;
          border-bottom:1px solid #e9dfd3;background:#fbf8f3;
        }
        .noorika-drawer-brand{
          display:flex;flex-direction:column;align-items:flex-start;
          gap:1px;text-decoration:none;color:#8d6a3f;
        }
        .noorika-drawer-brand img{
          display:block;width:112px;height:43px;object-fit:contain;object-position:left center;
        }
        .noorika-drawer-brand span{
          padding-left:4px;font:600 7px/1 Arial,sans-serif;
          letter-spacing:.27em;color:#9a8063;
        }
        .noorika-drawer-close{
          display:grid;place-items:center;width:38px;height:38px;
          border:1px solid #e5d9ca;border-radius:50%;
          background:transparent;color:#40352a;cursor:pointer;
          transition:background .2s ease,border-color .2s ease,transform .2s ease;
        }
        .noorika-drawer-close:hover{
          background:#f1e8dc;border-color:#c8a77c;transform:rotate(90deg);
        }
        .noorika-drawer-scroll{
          flex:1 1 auto;min-height:0;overflow-y:auto;
          overscroll-behavior:contain;padding:0 25px 24px;
          scrollbar-width:thin;scrollbar-color:#d7c4ad transparent;
        }
        .noorika-drawer-intro{
          position:relative;padding:29px 0 25px;
          border-bottom:1px solid #e8ded2;
        }
        .noorika-drawer-intro:after{
          content:'';position:absolute;left:0;bottom:-1px;
          width:42px;height:2px;background:#b18a58;
        }
        .noorika-drawer-intro>span,.noorika-drawer-label{
          display:block;margin:0;color:#a17b51;
          font:600 8px/1.4 Arial,sans-serif;letter-spacing:.25em;
        }
        .noorika-drawer-intro h2{
          margin:12px 0 9px;color:#30251d;
          font:400 clamp(27px,7vw,34px)/1.08 Georgia,'Times New Roman',serif;
          letter-spacing:-.035em;
        }
        .noorika-drawer-intro p{
          margin:0;color:#817469;font:11px/1.7 Arial,sans-serif;
          letter-spacing:.015em;
        }
        .noorika-drawer-nav{padding:22px 0 18px}
        .noorika-drawer-label{margin-bottom:9px}
        .noorika-drawer-nav>a{
          min-height:47px;display:flex;align-items:center;justify-content:space-between;
          border-bottom:1px solid #e9dfd3;color:#342a22;text-decoration:none;
          font:400 16px/1.2 Georgia,'Times New Roman',serif;
          transition:color .2s ease,padding .2s ease;
        }
        .noorika-drawer-nav>a svg,.noorika-drawer-collection-grid>a svg{
          color:#ad8b62;opacity:.65;transition:transform .2s ease,opacity .2s ease;
        }
        .noorika-drawer-nav>a:hover,.noorika-drawer-collection-grid>a:hover{
          color:#9b7040;padding-left:5px;
        }
        .noorika-drawer-nav>a:hover svg,.noorika-drawer-collection-grid>a:hover svg{
          opacity:1;transform:translateX(3px);
        }
        .noorika-drawer-collections{padding:2px 0 22px}
        .noorika-drawer-collection-grid{
          display:grid;grid-template-columns:1fr 1fr;column-gap:18px;
        }
        .noorika-drawer-collection-grid>a{
          min-width:0;min-height:49px;display:grid;
          grid-template-columns:20px minmax(0,1fr) 13px;
          align-items:center;gap:5px;
          border-bottom:1px solid #e9dfd3;
          color:#493c30;text-decoration:none;
          font:400 13px/1.2 Georgia,'Times New Roman',serif;
          transition:color .2s ease,padding .2s ease;
        }
        .noorika-drawer-collection-number{
          color:#b49a7c;font:500 8px/1 Arial,sans-serif;letter-spacing:.04em;
        }
        .noorika-drawer-collection-grid>a svg{justify-self:end}
        .noorika-drawer-footer{
          flex:0 0 auto;padding:14px 25px 18px;
          background:#f5eee5;border-top:1px solid #e8ded2;
        }
        .noorika-drawer-footer>a{
          min-height:42px;display:flex;align-items:center;gap:10px;
          color:#3b3027;text-decoration:none;
          font:500 12px/1 Arial,sans-serif;letter-spacing:.025em;
        }
        .noorika-drawer-footer>a svg:last-child{margin-left:auto;color:#a17b51}
        .noorika-drawer-footer>p{
          margin:9px 0 0;color:#a18b73;
          font:600 7px/1.4 Arial,sans-serif;letter-spacing:.24em;
        }
        @media(max-width:360px){
          .noorika-mobile-drawer{width:90vw}
          .noorika-drawer-scroll{padding-left:20px;padding-right:20px}
          .noorika-drawer-header{padding-left:18px;padding-right:18px}
          .noorika-drawer-collection-grid{column-gap:12px}
          .noorika-drawer-collection-grid>a{font-size:12px}
        }
        @media(prefers-reduced-motion:reduce){
          .noorika-mobile-drawer-layer,.noorika-drawer-backdrop,.noorika-mobile-drawer,
          .noorika-drawer-close,.noorika-drawer-nav>a,.noorika-drawer-collection-grid>a{
            transition:none!important;
          }
        }
      `}</style>
      {announcementEnabled && announcementText && <div className="noorika-announcement">✦ &nbsp; {announcementText} &nbsp; ✦ &nbsp; 25% OFF Select Styles &nbsp; ✦</div>}
      <header className="noorika-header">
        <div className="noorika-mainbar">
          <button
            className="noorika-mobile-trigger"
            type="button"
            onClick={() => setOpen(v => !v)}
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="noorika-mobile-drawer"
          >
            {open ? <X size={19} strokeWidth={1.6}/> : <Menu size={19} strokeWidth={1.6}/>}
          </button>
          <Link to="/" className="noorika-brand" aria-label="Home" onClick={closeMenu}>
            <img src={logoUrl} alt="Jewellery brand logo" />
          </Link>
          <nav className="noorika-primary-links" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <button type="button" aria-expanded={menuOpen} aria-haspopup="true" onMouseEnter={() => setMenuOpen(true)} onClick={() => setMenuOpen(v => !v)}>Collections <ChevronDown size={12}/></button>
            <Link to="/#brand-story">About Us</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/contact">Contact</Link>
          </nav>
          <div className="noorika-actions">
            <button type="button" aria-label="Search" onClick={() => setSearch(v => !v)}><Search size={19}/></button>
            <button type="button" aria-label="Account" onClick={() => navigate(user?.role === 'admin' ? '/admin' : '/account')}><UserRound size={19}/></button>
            <button type="button" aria-label={`Wishlist ${wishlistCount} saved items`} onClick={() => navigate('/wishlist')}><Heart size={19}/>{wishlistCount > 0 && <span className="noorika-count noorika-wishlist-count">{wishlistCount}</span>}</button>
            <button type="button" data-xaaj-cart-target="true" aria-label={`Shopping bag ${count || 0} items`} onClick={() => navigate('/cart')}><ShoppingBag size={19}/><span className="noorika-count">{count || 0}</span></button>
          </div>
        </div>
        {menuOpen && <div className="noorika-collection-panel" onMouseLeave={() => setMenuOpen(false)}>
          <div><h3>Explore the collections</h3><p>Discover the pieces that make every moment feel extraordinary.</p></div>
          <div className="noorika-collection-links">{collections.map(([label,to]) => <Link key={label} to={to} onClick={closeMenu}>{label}<ArrowRight size={14}/></Link>)}</div>
        </div>}
        <div className={`noorika-mobile-drawer-layer${open ? ' is-open' : ''}`} aria-hidden={!open}>
          <button
            className="noorika-drawer-backdrop"
            type="button"
            aria-label="Close navigation menu"
            tabIndex={open ? 0 : -1}
            disabled={!open}
            onClick={closeMenu}
          />
          <aside
            className="noorika-mobile-drawer"
            id="noorika-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Noorika navigation"
          >
            <div className="noorika-drawer-header">
              <Link to="/" className="noorika-drawer-brand" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                <img src={logoUrl} alt="NOORIKA" />
                <span>TIMELESS ELEGANCE</span>
              </Link>
              <button
                className="noorika-drawer-close"
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                tabIndex={open ? 0 : -1}
              >
                <X size={19} strokeWidth={1.5}/>
              </button>
            </div>

            <div className="noorika-drawer-scroll">
              <div className="noorika-drawer-intro">
                <span>THE NOORIKA EDIT</span>
                <h2>Discover your<br/>timeless piece.</h2>
                <p>Jewellery that makes every moment meaningful.</p>
              </div>

              <nav className="noorika-drawer-nav" aria-label="Explore Noorika">
                <p className="noorika-drawer-label">EXPLORE</p>
                <Link to="/" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                  <span>Home</span><ArrowRight size={15} strokeWidth={1.4}/>
                </Link>
                <Link to="/#brand-story" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                  <span>About Us</span><ArrowRight size={15} strokeWidth={1.4}/>
                </Link>
                <Link to="/blog" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                  <span>Journal</span><ArrowRight size={15} strokeWidth={1.4}/>
                </Link>
                <Link to="/contact" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                  <span>Contact</span><ArrowRight size={15} strokeWidth={1.4}/>
                </Link>
              </nav>

              <div className="noorika-drawer-collections">
                <p className="noorika-drawer-label">SHOP BY COLLECTION</p>
                <div className="noorika-drawer-collection-grid">
                  {collections.map(([label, to], index) => (
                    <Link key={label} to={to} onClick={closeMenu} tabIndex={open ? 0 : -1}>
                      <span className="noorika-drawer-collection-number">{String(index + 1).padStart(2, '0')}</span>
                      <span>{label}</span>
                      <ArrowRight size={13} strokeWidth={1.4}/>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="noorika-drawer-footer">
              <Link to="/account" onClick={closeMenu} tabIndex={open ? 0 : -1}>
                <UserRound size={16} strokeWidth={1.5}/>
                <span>My Account</span>
                <ArrowRight size={14} strokeWidth={1.4}/>
              </Link>
              <p>CRAFTED TO BE CHERISHED</p>
            </div>
          </aside>
        </div>
        {search && <form className="noorika-search-panel" onSubmit={event => {event.preventDefault();navigate(`/shop?search=${encodeURIComponent(event.currentTarget.q.value)}`);setSearch(false)}}>
          <Search size={18}/><input name="q" autoFocus placeholder="Search jewellery..."/><button type="submit">Search</button><button type="button" onClick={()=>setSearch(false)} aria-label="Close search"><X size={17}/></button>
        </form>}
      </header>
    </>
  )
}

// ============================================================
// BUTTON COMPONENT
// ============================================================

function Button({
  children,
  to,
  onClick,
  light = false,
  className = ''
}) {

  // If "to" exists, use Link.
  // Otherwise use normal button.
  const Tag = to ? Link : 'button'

  return (
    <Tag
      to={to}
      onClick={onClick}
      className={`button ${
        light ? 'button-light' : ''
      } ${className}`}
    >

      {children}

      <ArrowRight size={15} />

    </Tag>
  )
}


// ============================================================
// RATING COMPONENT
// ============================================================

function Rating({
  rating = 0,
  reviews = 0
}) {
  const numericRating = Math.max(
    0,
    Math.min(5, Number(rating) || 0)
  )

  const reviewCount = Number(reviews) || 0

  const fullStars = Math.floor(numericRating)

  const hasHalfStar =
    numericRating - fullStars >= 0.5

  const emptyStars =
    5 - fullStars - (hasHalfStar ? 1 : 0)

  return (
    <span
      className="rating"
      aria-label={`${numericRating.toFixed(1)} out of 5 stars, ${reviewCount} reviews`}
    >
      <span className="rating-stars">
        {'★'.repeat(fullStars)}
        {hasHalfStar && '★'}
        {'☆'.repeat(emptyStars)}
      </span>

      {reviewCount > 0 ? (
        <small>
          {numericRating.toFixed(1)} ({reviewCount})
        </small>
      ) : (
        <small>
          No reviews yet
        </small>
      )}
    </span>
  )
}


// ============================================================
// PRODUCT CARD — PREMIUM REDESIGN
// ============================================================

let adminPreviewSessionActive = false

const isAdminPreviewMode = () => {
  try {
    return (
      new URLSearchParams(window.location.search).get('xaajPreview') === '1' ||
      adminPreviewSessionActive
    )
  } catch {
    return adminPreviewSessionActive
  }
}

function ProductCard({
  product
}) {
  const {
    add,
    wish,
    toggleWish
  } = useStore()

  const [wishlistPulse, setWishlistPulse] = useState(false)
  const [cartPulse, setCartPulse] = useState(false)
  const [hovered, setHovered] = useState(false)

  // Always prefer the normalized id, with _id as a safe fallback.
  const productId = product.id || product._id

  const liked = wish.includes(productId)

  // Second product image for hover.
  const primaryImage = product.image || product.images?.[0] || ''
  const secondaryImage = product.images?.[1] || ''

  // ----------------------------------------------------------
  // Wishlist
  // ----------------------------------------------------------

  const handleWishlist = event => {
    event.preventDefault()
    event.stopPropagation()

    if (!productId) return

    toggleWish(productId)

    setWishlistPulse(true)

    window.setTimeout(() => {
      setWishlistPulse(false)
    }, 500)
  }

  // ----------------------------------------------------------
  // Add to cart
  // ----------------------------------------------------------

  const handleAddToCart = event => {
    event.preventDefault()
    event.stopPropagation()

    if (isAdminPreviewMode()) {
      window.alert(
        'Admin Preview Mode: adding products to cart is disabled.'
      )
      return
    }

    const card =
      event.currentTarget.closest('.product-card')

    const image =
      card?.querySelector('.product-image-primary')

    const cartTarget =
      document.querySelector(
        '[data-xaaj-cart-target="true"]'
      )

    const imageRect =
      image?.getBoundingClientRect()

    const cartRect =
      cartTarget?.getBoundingClientRect()

    add(product)

    setCartPulse(true)

    window.setTimeout(() => {
      setCartPulse(false)
    }, 1450)

    window.dispatchEvent(
      new CustomEvent('xaaj:cart-added')
    )

    if (cartTarget) {
      cartTarget.classList.remove('cart-bump')
      void cartTarget.offsetWidth
      cartTarget.classList.add('cart-bump')
      window.setTimeout(() => cartTarget.classList.remove('cart-bump'), 650)
    }

    if (!imageRect || !cartRect) return

    const clone = image.cloneNode(true)

    const startX = imageRect.left
    const startY = imageRect.top

    const endX =
      cartRect.left +
      cartRect.width / 2 -
      25

    const endY =
      cartRect.top +
      cartRect.height / 2 -
      25

    Object.assign(clone.style, {
      position: 'fixed',
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${Math.min(imageRect.width, 82)}px`,
      height: `${Math.min(imageRect.height, 82)}px`,
      objectFit: 'cover',
      borderRadius: '50%',
      zIndex: '20000',
      pointerEvents: 'none',
      margin: '0',
      boxShadow: '0 14px 40px rgba(41,40,37,.20)',
      transform: 'translate3d(0,0,0) scale(1)',
      opacity: '1',
      transition:
        'transform .78s cubic-bezier(.22,1,.36,1), opacity .78s ease'
    })

    document.body.appendChild(clone)

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        clone.style.transform =
          `translate3d(${endX - startX}px, ${endY - startY}px, 0) scale(.12)`

        clone.style.opacity = '0'
      })
    })

    window.setTimeout(() => {
      clone.remove()
    }, 850)
  }

  return (
    <>
      <style>{`
        .product-card .add { position:relative; overflow:hidden; transition:background .25s ease,color .25s ease,border-color .25s ease,transform .25s ease; }
        .product-card .add.add-success { opacity:1!important; background:#315b43!important; border-color:#315b43!important; color:#fff!important; transform:translateY(-2px); animation:noorika-add-confirm .42s ease both; }
        .product-card .add.add-success .add-label { display:inline!important; color:#fff!important; }
        .product-card .add.add-success .add-icon { display:inline-flex!important; align-items:center; justify-content:center; margin-left:7px; animation:noorika-check-pop .35s cubic-bezier(.2,.8,.2,1) both; }
        .noorika-actions [data-xaaj-cart-target].cart-bump { animation:noorika-cart-bump .55s ease; }
        @keyframes noorika-add-confirm { 0%{transform:scale(1)} 45%{transform:scale(1.045)} 100%{transform:scale(1)} }
        @keyframes noorika-check-pop { from{opacity:0;transform:scale(.4) rotate(-25deg)} to{opacity:1;transform:scale(1) rotate(0)} }
        @keyframes noorika-cart-bump { 0%,100%{transform:scale(1)} 35%{transform:scale(1.22);color:#a77b43} 70%{transform:scale(.94)} }
        @media(prefers-reduced-motion:reduce){.product-card .add,.product-card .add.add-success,.noorika-actions [data-xaaj-cart-target].cart-bump{animation:none!important;transition:none!important}}
      `}</style>
      <article className="product-card">

      {/* ======================================================
          PRODUCT IMAGE
          ====================================================== */}

      <div className="product-image" onMouseEnter={() => setHovered(true)} onFocus={() => setHovered(true)}>

        <Link
          to={`/product/${product.slug}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >

          {/* Original image */}
          <StoreProductImage
            className="product-image-primary"
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            width={600}
          />

          {/* Second image appears smoothly on hover */}
          {hovered && secondaryImage && secondaryImage !== primaryImage && (
            <StoreProductImage
              className="product-image-secondary"
              src={secondaryImage}
              alt=""
              loading="lazy"
            />
          )}

        </Link>

        {/* Product tag */}
        {product.tag && (
          <span className="tag">
            {product.tag}
          </span>
        )}

        {/* Wishlist */}
        <button
          type="button"
          className={`heart ${
            liked ? 'liked' : ''
          } ${
            wishlistPulse ? 'wishlist-pop' : ''
          }`}
          onClick={handleWishlist}
          aria-label={
            liked
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={liked}
        >
          <Heart
            size={18}
            strokeWidth={1.45}
            fill={
              liked
                ? 'currentColor'
                : 'none'
            }
          />

          <span className="heart-tooltip">
            {liked
              ? 'Saved'
              : 'Add to wishlist'}
          </span>
        </button>

        {/* Add to cart — kept in the original product-card position */}
        <span className="product-image-bottom-spacer" aria-hidden="true" />

      </div>

      {/* ======================================================
          PRODUCT INFORMATION
          ====================================================== */}

      <div className="product-copy">

        <div className="product-meta">
          <span className="product-category">
            {product.category}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="product-title-link"
        >
          <h3>{product.name}</h3>
        </Link>

        <p className="product-description">
          {product.description ||
            product.desc ||
            product.shortDescription ||
            'Beautifully crafted for everyday use.'}
        </p>

        <Rating
          rating={product.rating}
          reviews={
            product.reviewCount ??
            product.reviews ??
            0
          }
        />

        <div className="product-bottom-row">
          <div className="price">
            <strong>{money(product.price)}</strong>

            {Number(product.old || 0) > Number(product.price || 0) && (
              <del>{money(product.old)}</del>
            )}

            {Number(product.old || 0) > Number(product.price || 0) && (
              <span className="save-badge">
                {Math.round(
                  ((Number(product.old) - Number(product.price)) /
                    Number(product.old)) *
                    100
                )}% off
              </span>
            )}
          </div>

          <button
            type="button"
            className={`add ${cartPulse ? 'add-success' : ''}`}
            onClick={handleAddToCart}
            aria-live="polite"
            disabled={Number(product.stock ?? 0) <= 0}
            aria-label={
              Number(product.stock ?? 0) <= 0
                ? 'Out of stock'
                : `Add ${product.name} to cart`
            }
          >
            <span className="add-label">
              {Number(product.stock ?? 0) <= 0
                ? 'Out of stock'
                : cartPulse
                  ? 'Added to cart'
                  : 'Add to Cart'}
            </span>

            <span className="add-icon" aria-hidden="true">
              {Number(product.stock ?? 0) <= 0
                ? null
                : cartPulse
                  ? <Check size={15} />
                  : null}
            </span>

            <span className="add-shine" aria-hidden="true" />
          </button>
        </div>

        {/* Subtle stock cue */}
        {Number(product.stock ?? 0) > 0 &&
          Number(product.stock ?? 0) <= 5 && (
            <span className="low-stock">
              Only {product.stock} left
            </span>
          )}

      </div>

      </article>
    </>
  )
}


// ============================================================
// HOMEPAGE BEST SELLER CARD — EDITORIAL NOORIKA STYLE
// Used only in the homepage Best Sellers row. Shop/product pages
// continue using the existing ProductCard and its full functionality.
// ============================================================
function NoorikaBestSellerCard({ product }) {
  const { wish, toggleWish } = useStore()
  const productId = product.id || product._id
  const liked = wish.includes(productId)
  const image = product.image || product.images?.[0] || ''
  const material = product.material || product.materials || product.subtitle || product.category || ''

  return (
    <article className="wood-home-product">
      <div className="wood-home-product-image">
        <Link to={`/product/${product.slug}`} className="wood-home-product-image-link" aria-label={`View ${product.name}`}>
          <StoreProductImage className="wood-home-product-image-primary" src={image} alt={product.name} loading="lazy" />
          <span className="wood-home-product-quick">Quick view <ArrowRight size={14} /></span>
        </Link>
        <button type="button" className={`wood-home-product-heart${liked ? ' liked' : ''}`}
          onClick={event => { event.preventDefault(); event.stopPropagation(); if (productId) toggleWish(productId) }}
          aria-label={liked ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={liked}>
          <Heart size={22} strokeWidth={1.7} fill={liked ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="wood-home-product-details">
        <div className="wood-home-product-title-row">
          <Link to={`/product/${product.slug}`} className="wood-home-product-name">{product.name}</Link>
          <strong className="wood-home-product-price">{money(product.price)}</strong>
        </div>
        {material && <p className="wood-home-product-material">{material}</p>}
      </div>
    </article>
  )
}


// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({
  eyebrow,
  title,
  action
}) {

  return (
    <div className="section-heading">

      <div>

        <span className="eyebrow">
          {eyebrow}
        </span>

        <h2>
          {title}
        </h2>

      </div>


      {/* Optional Action Link */}
      {action && (
        <Link to={action.to}>

          {action.label}

          <ArrowRight
            size={14}
          />

        </Link>
      )}

    </div>
  )
}


// ============================================================
// NOORIKA HOME PAGE
// ============================================================


function Home() {
  const { bestSellingProducts = [], newArrivals = [], products: liveProducts = [] } = useStore()
  const [heroIndex, setHeroIndex] = useState(0)
  const [storyExpanded, setStoryExpanded] = useState(false)
  const [brandStoryImage, setBrandStoryImage] = useState('https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=90')

  // Load the Brand Story image saved from Admin > Brand Story.
  useEffect(() => {
    let cancelled = false

    const loadBrandStoryImage = async () => {
      try {
        const result = await apiRequest('/cms/section-images')
        const data = result?.data || result?.sectionImages || result || {}
        const image = normalizeNoorikaImageSource(
          data?.brandStory ||
          data?.brandStoryImage ||
          result?.brandStory
        )

        if (!cancelled && image) setBrandStoryImage(image)
      } catch (error) {
        console.error('Noorika Brand Story image load error:', error)
      }
    }

    loadBrandStoryImage()
    return () => { cancelled = true }
  }, [])
  const [heroSlides, setHeroSlides] = useState([])
  const [heroLoaded, setHeroLoaded] = useState(false)
  const [categoryCards, setCategoryCards] = useState([])
  const [promotionalBanner, setPromotionalBanner] = useState(null)

  // Load the promotional banner managed from Admin > Promotional Banner.
  useEffect(() => {
    let cancelled = false

    const loadPromotionalBanner = async () => {
      try {
        const result = await apiRequest('/cms/promotional-banner')
        const data = result?.data || result?.promotionalBanner || result?.banner || {}

        if (cancelled) return

        setPromotionalBanner({
          eyebrow: data.eyebrow || '',
          title: data.title || '',
          body: data.body || '',
          image: normalizeNoorikaImageSource(data.image),
          buttonText: data.buttonText || '',
          link: data.link || '/shop',
          enabled: data.enabled === true,
          alt: data.alt || data.title || 'Noorika Jewels promotional banner'
        })
      } catch (error) {
        console.error('Noorika promotional banner load error:', error)
        if (!cancelled) setPromotionalBanner(null)
      }
    }

    loadPromotionalBanner()
    return () => { cancelled = true }
  }, [])


  // Load the Category Showcase images saved from the Admin Panel.
  useEffect(() => {
    let cancelled = false

    const loadCategoryShowcase = async () => {
      try {
        const result = await apiRequest('/cms/category-showcase')
        const rawCards =
          result?.data?.cards ||
          result?.data?.categoryShowcase?.cards ||
          result?.categoryShowcase?.cards ||
          result?.cards ||
          []
        const savedCards = Array.isArray(rawCards)
          ? rawCards
              .filter(card => card && card.enabled !== false && normalizeNoorikaImageSource(card.image || card.imageUrl || card.media || card.thumbnail))
              .map(card => ({
                name: card.title || card.name || 'Jewellery',
                image: normalizeNoorikaImageSource(card.image || card.imageUrl || card.media || card.thumbnail),
                link: card.link || `/shop?category=${encodeURIComponent(card.title || card.name || '')}`,
                subtitle: card.subtitle || ''
              }))
          : []

        if (!cancelled) setCategoryCards(savedCards)
      } catch (error) {
        console.error('Noorika category showcase load error:', error)
      }
    }

    loadCategoryShowcase()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false

    // Render cached CMS slides immediately for repeat visitors.
    try {
      const cached = JSON.parse(window.localStorage.getItem('noorika-hero-raw') || 'null')
      if (Array.isArray(cached) && cached.length) {
        setHeroSlides(mapHeroSlides(cached))
        setHeroLoaded(true)
      }
    } catch {}

    const loadHero = async () => {
      try {
        const result = await apiRequest('/cms/hero')
        const raw =
          result?.data?.slides ||
          result?.data?.hero?.slides ||
          result?.hero?.slides ||
          result?.slides ||
          (Array.isArray(result?.data) ? result.data : [])

        if (cancelled) return
        try { window.localStorage.setItem('noorika-hero-raw', JSON.stringify(raw)) } catch {}
        const slides = mapHeroSlides(raw)
        setHeroSlides(slides)
        setHeroIndex(index => slides.length ? index % slides.length : 0)
      } catch (error) {
        console.error('Noorika hero load error:', error)
      } finally {
        if (!cancelled) setHeroLoaded(true)
      }
    }

    loadHero()
    return () => { cancelled = true }
  }, [])

  // Prioritize the first slide; warm the remaining slides gradually.
  useEffect(() => {
    if (!heroSlides.length) return
    const timers = []
    heroSlides.forEach((slide, index) => {
      const preload = () => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => noorikaLoadedHeroImageUrls.add(slide.image)
        img.src = optimizeImageUrl(slide.image, 1600)
      }
      if (index === 0) preload()
      else timers.push(window.setTimeout(preload, 600 * index))
    })
    return () => timers.forEach(window.clearTimeout)
  }, [heroSlides])

  useEffect(() => {
    if (heroSlides.length < 2) return
    const timer = window.setInterval(() => setHeroIndex(index => (index + 1) % heroSlides.length), 6000)
    return () => window.clearInterval(timer)
  }, [heroSlides.length])

  // Homepage featured products must come only from the live store data.
  // Do not append the locally imported sample/demo products.
  const allProducts = [
    ...(Array.isArray(bestSellingProducts) ? bestSellingProducts : []),
    ...(Array.isArray(newArrivals) ? newArrivals : []),
    ...(Array.isArray(liveProducts) ? liveProducts : [])
  ]
  const seen = new Set()
  const featuredProducts = allProducts.filter(product => {
    if (!product) return false
    const id = String(product.id || product._id || product.slug || product.name || '')
    if (!id || seen.has(id)) return false
    seen.add(id)
    const category = [product.category, product.productType, product.type, product.collection].filter(Boolean).join(' ').toLowerCase()
    return !/perfume|parfum|air freshener|diffuser/.test(category)
  }).slice(0, 5)

  const collectionTiles = [
    { title: 'Everyday Wear', subtitle: 'Minimal & elegant', image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=850&q=85', link: '/shop?collection=Everyday%20Wear' },
    { title: 'Bridal Collection', subtitle: 'For your special day', image: 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=850&q=85', link: '/shop?collection=Bridal' },
    { title: 'Gold Collection', subtitle: 'Classic & timeless', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1400&q=70', link: '/shop?collection=Gold' },
    { title: 'Silver Collection', subtitle: 'Modern & versatile', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=850&q=85', link: '/shop?collection=Silver' }
  ]

  return (
    <>
      <Header />
      <main className="noorika-home">
        <style>{`
          .noorika-home{--nk-ink:#211d19;--nk-muted:#766b60;--nk-gold:#b18a58;--nk-cream:#fbf8f3;--nk-line:#eee5da;background:#fff;color:var(--nk-ink);font-family:Arial,sans-serif}
          .noorika-home *{box-sizing:border-box}
          .noorika-home .woodistry-image-shell{position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;background:#eee5da}
          .noorika-home .woodistry-image-shimmer{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(110deg,#eee5da 8%,#f8f3ec 18%,#e9ddcf 33%,#eee5da 48%);background-size:220% 100%;animation:noorika-brand-shimmer 1.45s ease-in-out infinite}
          .noorika-home .woodistry-shimmer-wordmark{position:relative;z-index:2;color:#8b7157;font:600 11px/1 Arial,sans-serif;letter-spacing:.32em;text-transform:uppercase;text-shadow:0 1px 0 rgba(255,255,255,.7);opacity:.82}
          .noorika-home .woodistry-image-content{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .45s ease}
          .noorika-home .woodistry-image-content.is-visible{opacity:1}
          .noorika-home .nk-hero-image-shell{position:absolute;inset:0;z-index:0}
          .noorika-home .nk-hero-image{object-position:center 42%}
          .noorika-home .nk-category-photo .woodistry-image-shell{width:100%;aspect-ratio:1.18/1}
          .noorika-home .nk-category-photo .woodistry-image-content{transition:opacity .45s ease,transform .6s}
          .noorika-home .nk-category:hover .woodistry-image-content{transform:scale(1.035)}
          @keyframes noorika-brand-shimmer{0%{background-position:100% 0}100%{background-position:-120% 0}}
          .nk-hero{height:clamp(390px,34vw,560px);min-height:390px;position:relative;overflow:hidden;background:#d6c0a7}
          .nk-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;transition:opacity .5s}
          .nk-hero:after{content:"";position:absolute;z-index:1;inset:0;background:linear-gradient(90deg,rgba(246,235,220,.88) 0%,rgba(246,235,220,.64) 32%,rgba(246,235,220,.04) 67%,transparent)}
          .nk-hero-copy{position:absolute;z-index:2;left:clamp(28px,12.3vw,190px);top:50%;transform:translateY(-50%);max-width:470px}
          .nk-eyebrow{display:block;color:#78634e;font:600 10px Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase}
          .nk-hero h1{margin:16px 0 13px;color:#211d19;font:400 clamp(50px,5.2vw,82px)/.9 Georgia,'Times New Roman',serif;letter-spacing:-.045em}
          .nk-hero p{max-width:310px;margin:0 0 24px;color:#40362e;font:400 15px/1.65 Georgia,serif}
          .nk-button{display:inline-flex;align-items:center;justify-content:center;gap:18px;min-height:46px;padding:0 22px;background:#171717;color:#fff;text-decoration:none;font:600 10px Arial,sans-serif;letter-spacing:.13em;transition:background .2s}
          .nk-button:hover{background:#9a7448}
          .nk-arrow{position:absolute;z-index:3;top:50%;transform:translateY(-50%);width:42px;height:42px;border:1px solid #fff8;border-radius:50%;background:#1c1a18d9;color:#fff;font-size:21px;cursor:pointer}
          .nk-arrow.prev{left:22px}.nk-arrow.next{right:22px}
          .nk-dots{position:absolute;z-index:3;bottom:18px;left:50%;display:flex;gap:7px;transform:translateX(-50%)}
          .nk-dots button{width:6px;height:6px;padding:0;border:0;border-radius:50%;background:#fff8}.nk-dots button.active{background:#fff;width:20px;border-radius:8px}
          .nk-categories{padding:18px clamp(18px,3.2vw,52px) 22px;background:#fff}
          .nk-category-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}
          .nk-category{display:block;min-width:0;background:#f6f0e9;color:var(--nk-ink);text-decoration:none;text-align:center}
          .nk-category img{display:block;width:100%;aspect-ratio:1.18/1;object-fit:cover;transition:transform .6s}
          .nk-category:hover img{transform:scale(1.035)}
          .nk-category-photo{overflow:hidden;background:#eee4d8}
          .nk-category strong{display:block;padding:12px 5px 3px;font:400 17px Georgia,serif}
          .nk-category span{display:block;padding:0 5px 12px;color:#766b60;font:11px Georgia,serif}
          .nk-service{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;padding:22px clamp(20px,6vw,100px);background:#fbf8f3;border-top:1px solid var(--nk-line);border-bottom:1px solid var(--nk-line)}
          .nk-service>div{display:flex;align-items:center;justify-content:center;gap:13px}.nk-service svg{width:25px;height:25px;stroke-width:1.4}
          .nk-service span{display:flex;flex-direction:column;gap:5px}.nk-service b{font:600 10px Arial;letter-spacing:.09em}.nk-service small{font:11px Georgia,serif;color:#80756b}
          .nk-section{padding:58px clamp(20px,3.2vw,52px) 60px}
          .nk-heading{text-align:center;margin-bottom:28px}.nk-heading .nk-eyebrow{font-size:9px;letter-spacing:.25em;color:#8c8278}
          .nk-heading h2{margin:8px 0 0;font:400 clamp(32px,3vw,44px)/1.1 Georgia,serif;letter-spacing:-.025em}
          .nk-heading:after{content:"";display:block;width:42px;height:1px;margin:13px auto 0;background:#4b4037}
          .nk-product-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:17px}
          .nk-product-grid .product-card{border:1px solid #eee8e1;border-radius:0;box-shadow:none;background:#fff;min-width:0}
          .nk-product-grid .product-image{aspect-ratio: .82/1;background:#f4eee7}
          .nk-product-grid .product-image-primary,.nk-product-grid .product-image-secondary{object-fit:cover}
          .nk-product-grid .product-copy{padding:12px}
          .nk-product-grid .product-title-link h3{font:400 14px Georgia,serif;color:#2c251f}
          .nk-product-grid .product-description{font-size:11px;color:#80756b}
          .nk-product-grid .rating{font-size:11px}.nk-product-grid .rating-stars{color:#c58b31}
          .nk-product-grid .price strong{font-size:13px}
          .nk-product-grid .add{width:100%;margin-top:7px;min-height:36px;border-radius:0;background:#171717;color:#fff;font-size:11px}
          .nk-sale{margin:0 clamp(18px,2.3vw,36px);min-height:280px;position:relative;display:flex;align-items:center;overflow:hidden;background:#3a2618 url('https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1800&q=85') center/cover}
          .nk-sale:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(34,20,12,.94),rgba(34,20,12,.7) 38%,rgba(34,20,12,.05) 78%)}
          .nk-sale-copy{position:relative;z-index:1;padding:35px clamp(25px,10vw,150px);color:#f2d3a8}
          .nk-sale-copy small{font:600 10px Arial;letter-spacing:.28em}.nk-sale-copy strong{display:block;margin:9px 0;font:400 clamp(42px,5vw,72px)/1 Georgia,serif}.nk-sale-copy p{font:11px Arial;letter-spacing:.22em}
          .nk-sale-copy a{display:inline-flex;margin-top:12px;padding:13px 19px;background:#fbf8f3;color:#211d19;text-decoration:none;font:600 10px Arial;letter-spacing:.12em}
          .nk-collections{padding-top:48px}
          .nk-collection-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
          .nk-collection{color:var(--nk-ink);text-decoration:none;text-align:center;min-width:0}
          .nk-collection-photo{position:relative;display:block;width:100%;aspect-ratio:1.55/1;min-height:150px;overflow:hidden;background:#f1e8de}
          .nk-collection-photo .woodistry-image-shell{position:absolute;inset:0;width:100%;height:100%;min-height:0;aspect-ratio:auto}
          .nk-collection-photo .woodistry-image-content{display:block;width:100%;height:100%;object-fit:cover;transition:opacity .45s ease,transform .6s ease}
          .nk-collection:hover .nk-collection-photo .woodistry-image-content{transform:scale(1.045)}
          .nk-collection strong{display:block;margin-top:10px;font:400 17px Georgia,serif}.nk-collection small{display:block;margin-top:4px;color:#81766c;font:11px Georgia,serif}
          .nk-story{display:grid;grid-template-columns:1fr 1fr;min-height:420px;background:#f8f2eb}
          .nk-story-image{min-height:420px;background:#e9dfd4}.nk-story-image img{width:100%;height:100%;min-height:420px;display:block;object-fit:cover}
          .nk-story-copy{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(32px,6vw,90px)}
          .nk-story-copy h2{margin:14px 0;font:400 clamp(35px,3.6vw,54px)/1.04 Georgia,serif;letter-spacing:-.035em}
          .nk-story-copy p{max-width:470px;color:#6f6257;font:14px/1.85 Georgia,serif}
          .nk-story-copy button{margin-top:12px;padding:13px 18px;border:0;background:#171717;color:#fff;font:600 10px Arial;letter-spacing:.12em;cursor:pointer}
          .nk-reviews{padding-top:52px;padding-bottom:54px;background:#fff}
          .nk-review-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
          .nk-review{padding:20px;border:1px solid #eee8e1;background:#fff}.nk-review strong{font:500 13px Arial}.nk-review .stars{display:block;margin:8px 0;color:#c58b31;letter-spacing:.12em}.nk-review p{margin:0;color:#766b60;font:12px/1.7 Georgia,serif}
          .noorika-home .newsletter{margin-top:0;background:#f3e7d9!important}
          .noorika-collection-links a{min-height:66px;padding:14px 12px;background:rgba(255,255,255,.28);border-bottom:1px solid #e9dfd3}.noorika-collection-links a:hover{padding-left:17px;background:#fffaf4;color:#9b7040}
          @media(max-width:900px){.nk-category-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.nk-product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.nk-sale{min-height:240px}}
          @media(max-width:600px){
            .nk-hero{height:510px;min-height:510px}.nk-hero>img{object-position:61% center}.nk-hero:after{background:linear-gradient(90deg,rgba(246,235,220,.88),rgba(246,235,220,.5) 55%,rgba(246,235,220,.08))}
            .nk-hero-copy{left:22px;right:20px;top:48%;max-width:290px}.nk-hero h1{font-size:52px}.nk-hero p{font-size:13px;max-width:250px}.nk-arrow{width:34px;height:34px}.nk-arrow.prev{left:9px}.nk-arrow.next{right:9px}
            .nk-categories{padding:12px 12px 18px}.nk-category-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.nk-category img{aspect-ratio:1.2/1}.nk-category strong{font-size:15px;padding-top:9px}.nk-category span{font-size:10px;padding-bottom:9px}
            .nk-service{grid-template-columns:repeat(2,minmax(0,1fr));gap:17px 10px;padding:18px 15px}.nk-service>div{justify-content:flex-start;gap:9px}.nk-service svg{width:21px;height:21px}.nk-service b{font-size:9px}.nk-service small{font-size:9px}
            .nk-section{padding:42px 14px 46px}.nk-heading{margin-bottom:21px}.nk-heading h2{font-size:34px}.nk-product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.nk-product-grid .product-copy{padding:9px}.nk-product-grid .product-title-link h3{font-size:12px}.nk-product-grid .product-description{font-size:10px}
            .nk-sale{margin:0 12px;min-height:230px;background-position:62% center}.nk-sale-copy{padding:26px 20px}.nk-sale-copy strong{font-size:47px}.nk-sale-copy p{font-size:9px}
            .nk-collection-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 10px}.nk-collection-photo{aspect-ratio:1.25/1;min-height:125px}.nk-collection strong{font-size:15px}
            .nk-story{grid-template-columns:1fr}.nk-story-image,.nk-story-image img{min-height:300px;height:300px}.nk-story-copy{padding:34px 23px 40px}.nk-story-copy h2{font-size:39px}.nk-story-copy p{font-size:13px}
            .nk-review-grid{grid-template-columns:1fr;gap:10px}.nk-review{padding:16px}
          }
        `}</style>

        {heroSlides.length > 0 && <section className="nk-hero" aria-label="Noorika featured collection">
          <NoorikaImage
            key={heroSlides[heroIndex]?.image}
            src={heroSlides[heroIndex]?.image}
            alt={heroSlides[heroIndex]?.alt || 'Noorika jewellery'}
            className="nk-hero-image-shell"
            imageClassName="nk-hero-image"
            loading="eager"
            priority
            width={1600}
            responsive={false}
          />
          <div className="nk-hero-copy" key={heroIndex}>
            <span className="nk-eyebrow">{heroSlides[heroIndex]?.eyebrow}</span>
            <h1>{heroSlides[heroIndex]?.title}</h1>
            <p>{heroSlides[heroIndex]?.copy}</p>
            <Link className="nk-button" to={heroSlides[heroIndex]?.link || '/shop'}>{heroSlides[heroIndex]?.cta || 'SHOP NOW'} <ArrowRight size={15}/></Link>
          </div>
          <button className="nk-arrow prev" type="button" aria-label="Previous slide" onClick={()=>setHeroIndex(i=>(i+heroSlides.length-1)%heroSlides.length)}>‹</button>
          <button className="nk-arrow next" type="button" aria-label="Next slide" onClick={()=>setHeroIndex(i=>(i+1)%heroSlides.length)}>›</button>
          <div className="nk-dots">{heroSlides.map((slide,i)=><button key={i} type="button" aria-label={`Show slide ${i+1}`} className={heroIndex===i?'active':''} onClick={()=>setHeroIndex(i)}/>)}</div>
        </section>}

        {categoryCards.length > 0 && <section className="nk-categories" aria-label="Shop jewellery categories">
          <div className="nk-category-grid">{categoryCards.map((category,index)=><Link className="nk-category" key={`${category.name}-${index}`} to={category.link}>
            <div className="nk-category-photo">
              <NoorikaImage
                src={category.image}
                alt={category.name}
                imageClassName="nk-category-image"
                loading="lazy"
                width={500}
                sizes="(max-width: 600px) 50vw, 16vw"
              />
            </div>
            <strong>{category.name}</strong><span>{category.subtitle || 'Shop Now →'}</span>
          </Link>)}</div>
        </section>}

        <section className="nk-service">
          <div><Truck/><span><b>FREE SHIPPING</b><small>On orders above ₹999</small></span></div>
          <div><ShieldCheck/><span><b>SECURE PAYMENTS</b><small>100% secure checkout</small></span></div>
          <div><Package/><span><b>PREMIUM PACKAGING</b><small>Every order, a special unboxing</small></span></div>
          <div><ArrowRight/><span><b>EASY RETURNS</b><small>Hassle-free 7 days</small></span></div>
        </section>

        <section className="nk-section">
          <div className="nk-heading"><span className="nk-eyebrow">OUR FAVOURITES</span><h2>Best Sellers</h2></div>
          {featuredProducts.length ? <div className="nk-product-grid">{featuredProducts.map((product,index)=><ProductCard key={product.id||product._id||product.slug||index} product={product}/>)}</div> : <p style={{textAlign:'center',color:'#766b60',fontFamily:'Georgia,serif'}}>Your best-selling jewellery pieces will appear here once products are added in the Admin Panel.</p>}
        </section>

        {promotionalBanner?.enabled && (
          <section
            className="nk-sale"
            aria-label="Noorika promotional offer"
            style={promotionalBanner.image ? {
              backgroundImage: `url(${JSON.stringify(promotionalBanner.image)})`
            } : undefined}
          >
            <div className="nk-sale-copy">
              {promotionalBanner.eyebrow && <small>{promotionalBanner.eyebrow}</small>}
              {promotionalBanner.title && <strong>{promotionalBanner.title}</strong>}
              {promotionalBanner.body && <p>{promotionalBanner.body}</p>}
              {promotionalBanner.buttonText && (
                <Link to={promotionalBanner.link || '/shop'}>
                  {promotionalBanner.buttonText} <ArrowRight size={14}/>
                </Link>
              )}
            </div>
          </section>
        )}

        <section className="nk-section nk-collections">
          <div className="nk-heading"><span className="nk-eyebrow">CURATED FOR YOU</span><h2>Shop by Collection</h2></div>
          <div className="nk-collection-grid">{collectionTiles.map(item=><Link className="nk-collection" to={item.link} key={item.title}><div className="nk-collection-photo"><NoorikaImage src={item.image} alt={item.title} loading="lazy" width={600} sizes="(max-width: 600px) 50vw, 25vw"/></div><strong>{item.title}</strong><small>{item.subtitle}</small></Link>)}</div>
        </section>

        <section id="brand-story" className="nk-story">
          <div className="nk-story-image"><NoorikaImage src={brandStoryImage} alt="Noorika fine jewellery craftsmanship" loading="lazy" width={1000} sizes="(max-width: 600px) 100vw, 50vw"/></div>
          <div className="nk-story-copy"><span className="nk-eyebrow">OUR STORY</span><h2>Crafted with Passion,<br/>Made for Generations</h2><p>At Noorika Jewels, every piece tells a story of elegance, celebration and timeless beauty. Discover thoughtfully selected jewellery designed to be cherished today and passed on for years to come.</p>{storyExpanded&&<p>From everyday essentials to unforgettable occasion pieces, we believe the finest details make every moment more meaningful.</p>}<button type="button" onClick={()=>setStoryExpanded(v=>!v)}>{storyExpanded?'SHOW LESS':'SHOW MORE'} <ArrowRight size={14}/></button></div>
        </section>

        <BlogSection />
        <Newsletter />
      </main>
      <Footer />
    </>
  )
}

// ============================================================
// NEWSLETTER
// ============================================================

function Newsletter() {

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [popup, setPopup] = useState(null)

  const closePopup = () => {
    setPopup(null)
  }

  const handleSubmit = async event => {
    event.preventDefault()

    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail) {
      setPopup({
        type: 'error',
        title: 'Email required',
        message: 'Please enter your email address to subscribe.'
      })
      return
    }

    setLoading(true)

    try {
      const result = await newsletterService.subscribe(cleanEmail)

      setEmail('')

      setPopup({
        type: 'success',
        title: 'Welcome to Noorika Jewels',
        message:
          result?.message ||
          'You’re on the list. We’ll share new collections, exclusive offers and jewellery inspiration with you.'
      })

    } catch (error) {

      const code = error?.data?.code

      if (
        code === 'ALREADY_SUBSCRIBED' ||
        error?.status === 409
      ) {
        setPopup({
          type: 'already',
          title: 'You’re already on the list',
          message:
            'This email is already subscribed to Noorika Jewels notes. We’re glad to have you with us.'
        })
      } else {
        setPopup({
          type: 'error',
          title: 'Something went wrong',
          message:
            error?.data?.message ||
            error?.message ||
            'We could not complete your subscription right now. Please try again.'
        })
      }

    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        .noorika-home .noorika-newsletter {
          position: relative !important;
          isolation: isolate !important;
          box-sizing: border-box !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          width: 100% !important;
          min-height: 0 !important;
          margin: 0 !important;
          padding: 54px 24px 58px !important;
          overflow: hidden !important;
          text-align: center !important;
          color: #49301d !important;
          background: #F4EEE5 !important;
          border-top: 1px solid #DED2C3 !important;
          border-bottom: 1px solid #DED2C3 !important;
          box-shadow: none !important;
        }
        .noorika-home .noorika-newsletter:before {
          content: none !important;
          display: none !important;
        }
        .noorika-home .noorika-newsletter:after {
          content: none !important;
          display: none !important;
        }
        .noorika-home .noorika-newsletter > .eyebrow {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 18px !important;
          margin: 0 0 17px !important;
          color: #85613b !important;
          font: 600 10px/1.4 Arial,sans-serif !important;
          letter-spacing: .28em !important;
          text-transform: uppercase !important;
        }
        .noorika-home .noorika-newsletter > .eyebrow:before,
        .noorika-home .noorika-newsletter > .eyebrow:after {
          content: "" !important;
          display: block !important;
          width: clamp(28px, 5vw, 72px) !important;
          height: 1px !important;
          background: linear-gradient(90deg, transparent, #c39255) !important;
        }
        .noorika-home .noorika-newsletter > .eyebrow:after {
          transform: scaleX(-1) !important;
        }
        .noorika-home .noorika-newsletter h2 {
          position: relative !important;
          margin: 0 !important;
          color: #4a2e19 !important;
          font: 400 clamp(36px, 4.1vw, 58px)/1.08 Georgia,"Times New Roman",serif !important;
          letter-spacing: -.045em !important;
          text-shadow: 0 1px 0 rgba(255,255,255,.65) !important;
        }
        .noorika-home .noorika-newsletter > p {
          max-width: 720px !important;
          margin: 17px auto 30px !important;
          color: #75583e !important;
          font: italic 16px/1.65 Georgia,"Times New Roman",serif !important;
        }
        .noorika-home .noorika-newsletter form {
          position: relative !important;
          z-index: 1 !important;
          box-sizing: border-box !important;
          display: flex !important;
          align-items: stretch !important;
          gap: 0 !important;
          width: min(100%, 620px) !important;
          max-width: 620px !important;
          min-height: 62px !important;
          margin: 0 auto !important;
          padding: 0 !important;
          overflow: hidden !important;
          border: 1px solid #c5965a !important;
          border-radius: 7px !important;
          background: #FBF8F3 !important;
          box-shadow: 0 5px 16px rgba(48,34,27,.05) !important;
          transition: border-color .2s ease, box-shadow .2s ease !important;
        }
        .noorika-home .noorika-newsletter form:focus-within {
          border-color: #8e6032 !important;
          box-shadow: 0 0 0 3px rgba(189,139,78,.13), 0 8px 22px rgba(102,68,34,.08) !important;
        }
        .noorika-home .noorika-newsletter form input {
          flex: 1 1 auto !important;
          width: 0 !important;
          min-width: 0 !important;
          padding: 14px 22px !important;
          border: 0 !important;
          border-radius: 0 !important;
          outline: none !important;
          background: transparent !important;
          color: #49301d !important;
          box-shadow: none !important;
          font: 400 14px/1.5 Arial,sans-serif !important;
        }
        .noorika-home .noorika-newsletter form input::placeholder {
          color: #8a735d !important;
          opacity: 1 !important;
        }
        .noorika-home .noorika-newsletter form button {
          flex: 0 0 auto !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 12px !important;
          min-width: 176px !important;
          padding: 0 24px !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: linear-gradient(135deg,#65401f,#3f2817) !important;
          color: #fff8ed !important;
          font: 600 10px/1 Arial,sans-serif !important;
          letter-spacing: .16em !important;
          text-transform: uppercase !important;
          box-shadow: none !important;
          cursor: pointer !important;
          transition: background .2s ease !important;
        }
        .noorika-home .noorika-newsletter form button:hover {
          background: linear-gradient(135deg,#80572f,#52351e) !important;
        }
        .noorika-home .noorika-newsletter form button svg {
          width: 17px !important;
          height: 17px !important;
          stroke-width: 1.7 !important;
        }
        @media (max-width: 600px) {
          .noorika-home .noorika-newsletter {
            min-height: 0 !important;
            padding: 42px 18px 46px !important;
          }
          .noorika-home .noorika-newsletter > .eyebrow {
            gap: 10px !important;
            margin-bottom: 14px !important;
            font-size: 9px !important;
            letter-spacing: .2em !important;
          }
          .noorika-home .noorika-newsletter h2 {
            max-width: 340px !important;
            font-size: clamp(34px, 9vw, 43px) !important;
            line-height: 1.08 !important;
          }
          .noorika-home .noorika-newsletter > p {
            max-width: 340px !important;
            margin: 14px auto 24px !important;
            font-size: 13px !important;
            line-height: 1.6 !important;
          }
          .noorika-home .noorika-newsletter form {
            min-height: 54px !important;
            border-radius: 6px !important;
          }
          .noorika-home .noorika-newsletter form input {
            padding: 12px 11px !important;
            font-size: 12px !important;
          }
          .noorika-home .noorika-newsletter form button {
            min-width: 112px !important;
            gap: 6px !important;
            padding: 0 10px !important;
            font-size: 9px !important;
            letter-spacing: .09em !important;
          }
          .noorika-home .noorika-newsletter form button svg {
            width: 14px !important;
            height: 14px !important;
          }
        }
      `}</style>
      <section className="newsletter noorika-newsletter">

        <span className="eyebrow">
          A little note from us
        </span>

        <h2>
          Subscribe to our Emails
        </h2>

        <p>
          Be the first to know about new collections, exclusive offers, styling tips, and jewellery care.
        </p>

        <form onSubmit={handleSubmit}>

          <input
            type="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
            autoComplete="email"
            placeholder="Enter your email address"
            disabled={loading}
            aria-label="Your email address"
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'wait' : 'pointer'
            }}
          >
            {loading ? 'Subscribing...' : 'Subscribe'}

            {!loading && (
              <ArrowRight size={14} />
            )}
          </button>

        </form>

      </section>


      {/* ========================================================
          NEWSLETTER POPUP
      ======================================================== */}

      {popup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="xaaj-newsletter-popup-title"
          onClick={event => {
            if (event.target === event.currentTarget) {
              closePopup()
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: 'rgba(35, 32, 28, 0.48)',
            backdropFilter: 'blur(8px)'
          }}
        >

          <div
            style={{
              position: 'relative',
              width: 'min(100%, 480px)',
              padding: '42px 34px 34px',
              textAlign: 'center',
              background: '#fffdf9',
              border: '1px solid #e8e0d5',
              borderRadius: '24px',
              boxShadow: '0 30px 80px rgba(41,40,37,.22)'
            }}
          >

            <button
              type="button"
              onClick={closePopup}
              aria-label="Close newsletter popup"
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '36px',
                height: '36px',
                display: 'grid',
                placeItems: 'center',
                padding: 0,
                border: '1px solid #e5ddd2',
                borderRadius: '50%',
                background: '#fff',
                color: '#292824',
                cursor: 'pointer'
              }}
            >
              <X size={17} strokeWidth={1.5} />
            </button>


            <div
              style={{
                width: '54px',
                height: '54px',
                margin: '0 auto 20px',
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                background:
                  popup.type === 'error'
                    ? '#f6ebe6'
                    : '#f5eee4',
                color: '#b84d32',
                fontFamily: 'Georgia, serif',
                fontSize: '23px'
              }}
            >
              {popup.type === 'error' ? '!' : '♡'}
            </div>


            <span
              style={{
                display: 'block',
                marginBottom: '10px',
                fontSize: '11px',
                letterSpacing: '3px',
                textTransform: 'uppercase',
                color: '#b84d32',
                fontWeight: 600
              }}
            >
              Noorika
            </span>


            <h3
              id="xaaj-newsletter-popup-title"
              style={{
                margin: '0 0 14px',
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '30px',
                lineHeight: 1.2,
                fontWeight: 400,
                color: '#292824'
              }}
            >
              {popup.title}
            </h3>


            <p
              style={{
                maxWidth: '390px',
                margin: '0 auto',
                fontSize: '15px',
                lineHeight: 1.75,
                color: '#706d67'
              }}
            >
              {popup.message}
            </p>


            <div
              style={{
                width: '54px',
                height: '1px',
                margin: '25px auto 24px',
                background: '#d9d0c5'
              }}
            />


            <button
              type="button"
              onClick={closePopup}
              style={{
                minWidth: '150px',
                padding: '13px 24px',
                border: '1px solid #292824',
                borderRadius: '999px',
                background: '#292824',
                color: '#fff',
                fontSize: '13px',
                letterSpacing: '.5px',
                cursor: 'pointer'
              }}
            >
              Continue shopping
            </button>

          </div>

        </div>
      )}
    </>
  )
}


// ============================================================
// CONTACT FORM
// ============================================================

function ContactForm() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: ''
  })

  const [loading, setLoading] = useState(false)
  const [popup, setPopup] = useState(null)

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({
      ...current,
      [name]: value
    }))
  }

  const handleSubmit = async event => {
    event.preventDefault()

    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const phone = form.phone.trim()
    const message = form.message.trim()

    if (!name || !email || !message) {
      setPopup({
        type: 'error',
        title: 'A few details are missing',
        message: 'Please enter your name, email address and message.'
      })
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setPopup({
        type: 'error',
        title: 'Invalid email address',
        message: 'Please enter a valid email address and try again.'
      })
      return
    }

    setLoading(true)

    try {
      const result = await contactService.send({
        name,
        email,
        phone,
        message
      })

      setForm({
        name: '',
        email: '',
        phone: '',
        message: ''
      })

      setPopup({
        type: 'success',
        title: 'Message received',
        message:
          result?.message ||
          'Thank you for reaching out to Noorika Jewels. Our team will get back to you shortly.'
      })
    } catch (error) {
      setPopup({
        type: 'error',
        title: 'Something went wrong',
        message:
          error?.data?.message ||
          error?.message ||
          'We could not send your message right now. Please try again or contact us directly.'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div
        className="xaaj-contact-layout"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 760px)',
          justifyContent: 'center',
          gap: '0',
          marginTop: '0',
          alignItems: 'stretch'
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            padding: '34px',
            border: '1px solid #e7dfd4',
            borderRadius: '24px',
            background: '#fffdf9',
            boxShadow: '0 18px 55px rgba(41,40,37,.06)'
          }}
        >
          <div style={{ marginBottom: '26px' }}>
            <span className="eyebrow">Send a message</span>
            <h2
              style={{
                margin: '9px 0 0',
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '30px',
                lineHeight: 1.2,
                fontWeight: 400
              }}
            >
              Tell us how we can help.
            </h2>
          </div>

          <div
            className="xaaj-contact-fields"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '18px'
            }}
          >
            <label style={{ display: 'grid', gap: '8px' }}>
              <span className="eyebrow">Name *</span>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                maxLength={80}
                autoComplete="name"
                placeholder="Your name"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px 15px',
                  border: '1px solid #ddd4c8',
                  borderRadius: '12px',
                  background: '#fff',
                  color: '#292824',
                  outline: 'none'
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '8px' }}>
              <span className="eyebrow">Email *</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                maxLength={254}
                autoComplete="email"
                placeholder="you@example.com"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px 15px',
                  border: '1px solid #ddd4c8',
                  borderRadius: '12px',
                  background: '#fff',
                  color: '#292824',
                  outline: 'none'
                }}
              />
            </label>

            <label
              style={{
                display: 'grid',
                gap: '8px',
                gridColumn: '1 / -1'
              }}
            >
              <span className="eyebrow">Phone</span>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                maxLength={15}
                autoComplete="tel"
                placeholder="Your phone number"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px 15px',
                  border: '1px solid #ddd4c8',
                  borderRadius: '12px',
                  background: '#fff',
                  color: '#292824',
                  outline: 'none'
                }}
              />
            </label>

            <label
              style={{
                display: 'grid',
                gap: '8px',
                gridColumn: '1 / -1'
              }}
            >
              <span className="eyebrow">Message *</span>
              <textarea
                name="message"
                value={form.message}
                onChange={handleChange}
                required
                maxLength={2000}
                rows={7}
                placeholder="Tell us what you need help with..."
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px 15px',
                  border: '1px solid #ddd4c8',
                  borderRadius: '12px',
                  background: '#fff',
                  color: '#292824',
                  outline: 'none',
                  resize: 'vertical',
                  minHeight: '150px',
                  fontFamily: 'inherit'
                }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '24px',
              width: '100%',
              minHeight: '50px',
              border: '1px solid #292824',
              borderRadius: '999px',
              background: '#292824',
              color: '#fff',
              fontSize: '13px',
              letterSpacing: '.4px',
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading ? .7 : 1
            }}
          >
            {loading ? 'Sending message...' : 'Send message'}
          </button>
        </form>
      </div>

      {popup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="xaaj-contact-popup-title"
          onClick={event => {
            if (event.target === event.currentTarget) {
              setPopup(null)
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: 'rgba(35,32,28,.48)',
            backdropFilter: 'blur(8px)'
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 'min(100%, 480px)',
              padding: '42px 34px 34px',
              textAlign: 'center',
              background: '#fffdf9',
              border: '1px solid #e8e0d5',
              borderRadius: '24px',
              boxShadow: '0 30px 80px rgba(41,40,37,.22)'
            }}
          >
            <button
              type="button"
              onClick={() => setPopup(null)}
              aria-label="Close contact popup"
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '36px',
                height: '36px',
                display: 'grid',
                placeItems: 'center',
                padding: 0,
                border: '1px solid #e5ddd2',
                borderRadius: '50%',
                background: '#fff',
                color: '#292824',
                cursor: 'pointer'
              }}
            >
              <X size={17} strokeWidth={1.5} />
            </button>

            <div
              style={{
                width: '54px',
                height: '54px',
                margin: '0 auto 20px',
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                background: popup.type === 'error' ? '#f6ebe6' : '#f5eee4',
                color: '#b84d32',
                fontFamily: 'Georgia, serif',
                fontSize: '23px'
              }}
            >
              {popup.type === 'error' ? '!' : '♡'}
            </div>

            <span
              style={{
                display: 'block',
                marginBottom: '10px',
                fontSize: '11px',
                letterSpacing: '3px',
                textTransform: 'uppercase',
                color: '#b84d32',
                fontWeight: 600
              }}
            >
              Noorika
            </span>

            <h3
              id="xaaj-contact-popup-title"
              style={{
                margin: '0 0 14px',
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '30px',
                lineHeight: 1.2,
                fontWeight: 400,
                color: '#292824'
              }}
            >
              {popup.title}
            </h3>

            <p
              style={{
                maxWidth: '390px',
                margin: '0 auto',
                fontSize: '15px',
                lineHeight: 1.75,
                color: '#706d67'
              }}
            >
              {popup.message}
            </p>

            <div
              style={{
                width: '54px',
                height: '1px',
                margin: '25px auto 24px',
                background: '#d9d0c5'
              }}
            />

            <button
              type="button"
              onClick={() => setPopup(null)}
              style={{
                minWidth: '150px',
                padding: '13px 24px',
                border: '1px solid #292824',
                borderRadius: '999px',
                background: '#292824',
                color: '#fff',
                fontSize: '13px',
                letterSpacing: '.5px',
                cursor: 'pointer'
              }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </>
  )
}


// ============================================================
// FOOTER — NOORIKA WALNUT EDITION
// Footer-only redesign. Existing routes and interactions are preserved.
// ============================================================

function Footer() {
  const [openFooterSection, setOpenFooterSection] = useState('contact')
  const [shopAllOpen, setShopAllOpen] = useState(false)
  const toggleFooterSection = section => setOpenFooterSection(current => current === section ? '' : section)
  const footerLocation = useLocation()
  const isBlogRoute = footerLocation.pathname === '/blog' || footerLocation.pathname.startsWith('/blog/')
  const showUpdatingSoon = event => {
    event.preventDefault()
    window.alert('Updating soon')
  }

  return (
    <>
      <style>{`
        .wood-footer {
          --footer-bg: #F4EEE5;
          --footer-text: #30221B;
          --footer-muted: #796B60;
          --footer-accent: #b18a58;
          position: relative;
          overflow: hidden;
          background: var(--footer-bg);
          color: var(--footer-text);
          padding: 0 max(8.3%, calc((100% - 1550px) / 2)) 22px;
          isolation: isolate;
          border-top: 1px solid #DED2C3;
        }
        .wood-footer::before { content: none; }
        .wood-footer-main {
          display: grid;
          grid-template-columns: minmax(250px, 1.7fr) minmax(130px, .75fr) minmax(150px, .75fr) minmax(245px, 1.2fr);
          gap: clamp(28px, 4.5vw, 76px);
          padding: 76px 0 66px;
          align-items: start;
        }
        .wood-footer-brand { display: inline-flex; color: inherit; text-decoration: none; align-items: center; }
        .wood-footer-logo { display: block; width: min(245px, 100%); height: 66px; object-fit: contain; object-position: left center; filter: none; }
        .wood-footer-fallback { display: block; font: 500 clamp(25px, 3vw, 38px)/1.15 Georgia, 'Times New Roman', serif; letter-spacing: .02em; }
        .wood-footer-brand-note { display: flex; align-items: center; gap: 10px; margin: 16px 0 22px; color: #B18A58; font-size: 9px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; }
        .wood-footer-brand-note::before { content: ''; width: 34px; height: 1px; background: var(--footer-accent); }
        .wood-footer-tagline { max-width: 360px; margin: 0; color: var(--footer-muted); font: 400 15px/1.8 Georgia, 'Times New Roman', serif; }
        .wood-footer-kicker { display: block; margin: 4px 0 26px; color: #30221B; font: 400 25px/1.2 Georgia, 'Times New Roman', serif; letter-spacing: -.02em; }
        .wood-footer-column { display: flex; flex-direction: column; align-items: flex-start; gap: 15px; min-width: 0; }
        .wood-footer-column a { color: var(--footer-muted); text-decoration: none; font-size: 12px; line-height: 1.6; transition: color .2s ease; }
        .wood-footer-column a:hover { color: #B18A58; }
        .wood-footer-shop-all { position: relative; width: 100%; }
        .wood-footer-shop-all-trigger {
          display: inline-flex; align-items: center; justify-content: flex-start; gap: 7px;
          width: fit-content; max-width: 100%; padding: 0; border: 0; background: transparent;
          color: var(--footer-muted); text-align: left; font: inherit; font-size: 12px;
          line-height: 1.6; cursor: pointer;
        }
        .wood-footer-shop-all-trigger svg { color: var(--footer-accent); transition: transform .2s ease; }
        .wood-footer-shop-all.is-open .wood-footer-shop-all-trigger svg { transform: rotate(180deg); }
        .wood-footer-shop-dropdown {
          display: none; position: absolute; z-index: 5; top: calc(100% + 10px); left: -14px;
          min-width: 190px; padding: 10px 14px; background: #FBF8F3;
          border: 1px solid #DED2C3; box-shadow: 0 12px 28px rgba(48,34,27,.10);
        }
        .wood-footer-shop-all.is-open .wood-footer-shop-dropdown { display: flex; flex-direction: column; gap: 11px; }
        .wood-footer-shop-dropdown a { display: block; padding: 3px 0; }
        .wood-footer-accordion-trigger { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 0; border: 0; background: transparent; text-align: left; color: #30221B; font: 400 25px/1.2 Georgia, 'Times New Roman', serif; letter-spacing: -.02em; cursor: pointer; }
        .wood-footer-accordion-icon { display: none; flex-shrink: 0; transition: transform .2s ease; }
        .wood-footer-column.is-expanded .wood-footer-accordion-icon { transform: rotate(45deg); }
        .wood-footer-contact { border-left: 1px solid #DED2C3; padding-left: clamp(24px, 3vw, 48px); gap: 22px; }
        .wood-footer-contact .wood-footer-kicker { display: none; }
        .wood-footer-contact-row { display: flex; align-items: flex-start; gap: 18px; color: var(--footer-muted); font-size: 12px; line-height: 1.7; }
        .wood-footer-contact-row svg { flex: 0 0 22px; color: #B18A58; margin-top: 1px; }
        .wood-footer-contact-row a { color: inherit; text-decoration: none; }
        .wood-footer-social { display: flex; align-items: center; gap: 20px; margin-top: 2px; }
        .wood-footer-social a { display: inline-flex; align-items: center; justify-content: center; color: #B18A58; transition: color .2s ease; }
        .wood-footer-social a:hover { color: #B18A58; }
        .wood-footer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 20px; border-top: 1px solid #DED2C3; padding-top: 22px; color: #796B60; font-size: 10px; letter-spacing: .025em; }
        .wood-footer-legal { display: flex; flex-wrap: wrap; gap: 20px; }
        .wood-footer-legal a { color: inherit; text-decoration: none; transition: color .2s ease; }
        .wood-footer-legal a:hover { color: #B18A58; }
        .wood-footer-legal a + a { position: relative; }
        .wood-footer-legal a + a::before { content: ''; position: absolute; left: -11px; top: 2px; height: 12px; width: 1px; background: rgba(222,205,188,.25); }
        @media (max-width: 900px) {
          .wood-footer { padding: 0 5% 22px; }
          .wood-footer-main { grid-template-columns: minmax(220px, 1.3fr) repeat(2, minmax(120px, .8fr)); gap: 38px 30px; padding: 56px 0 48px; }
          .wood-footer-brand-block { grid-column: 1 / -1; }
          .wood-footer-contact { border-left: 0; padding-left: 0; }
          .wood-footer-contact .wood-footer-kicker { display: block; }
        }
        @media (max-width: 560px) {
          .wood-footer { padding: 0 22px 20px; }
          .wood-footer-main { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 34px 22px; padding: 42px 0 36px; }
          .wood-footer-brand-block { grid-column: 1 / -1; }
          .wood-footer-logo { width: 210px; height: 56px; }
          .wood-footer-tagline { max-width: 330px; font-size: 14px; }
          .wood-footer-brand-note { margin: 14px 0 18px; font-size: 8px; }
          .wood-footer-kicker, .wood-footer-accordion-trigger { margin: 0 0 18px; font-size: 22px; }
          .wood-footer-column { gap: 13px; min-width: 0; }
          .wood-footer-accordion-trigger { padding: 0 0 12px; border-bottom: 1px solid #DED2C3; margin-bottom: 0; }
          .wood-footer-accordion-icon { display: block; }
          .wood-footer-column:not(.is-expanded) > a { display: none; }
          .wood-footer-column > a { font-size: 12px; }
          .wood-footer-column.is-expanded { gap: 13px; }
          .wood-footer-contact { grid-column: 1 / -1; border-top: 1px solid #DED2C3; padding: 24px 0 0; gap: 17px; }
          .wood-footer-contact .wood-footer-kicker { margin-bottom: 3px; }
          .wood-footer-contact .wood-footer-contact-row { gap: 13px; }
          .wood-footer-bottom { align-items: flex-start; flex-direction: column; gap: 15px; line-height: 1.7; }
          .wood-footer-legal { gap: 16px 20px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .wood-footer-column a, .wood-footer-social a, .wood-footer-legal a { transition: none; }
        }
        /* Premium warm-ivory footer palette, matched to the storefront. */
        .wood-footer, .tpe-home + .wood-footer { background: #F4EEE5 !important; color: #30221B !important; }
        .wood-footer .wood-footer-kicker, .wood-footer .wood-footer-accordion-trigger { color: #30221B !important; }
        .wood-footer .wood-footer-column a, .wood-footer .wood-footer-contact-row, .wood-footer .wood-footer-contact-row a { color: #796B60 !important; }
        .wood-footer .wood-footer-contact-row svg { color: #B18A58 !important; }
        .wood-footer .wood-footer-brand-note { color: #B18A58 !important; }
        .wood-footer .wood-footer-tagline { color: #796B60 !important; font-weight: 400 !important; }\n        .wood-footer a, .wood-footer p, .wood-footer .wood-footer-contact-row, .wood-footer .wood-footer-bottom { font-weight: 400 !important; }
        .wood-footer .wood-footer-bottom { color: #796B60 !important; }
        @media (max-width: 560px) {
          .wood-footer, .tpe-home + .wood-footer { padding: 0 28px 26px !important; background: #F4EEE5 !important; color: #30221B !important; }
          .wood-footer-main { display: flex !important; flex-direction: column !important; gap: 0 !important; padding: 0 !important; }
          .wood-footer-brand-block { display: none !important; }
          .wood-footer-column { width: 100% !important; gap: 0 !important; border-bottom: 1px solid #DED2C3 !important; }
          .wood-footer-column .wood-footer-accordion-trigger { display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; min-height: 68px !important; padding: 0 !important; margin: 0 !important; border: 0 !important; color: #30221B !important; font: 400 21px/1.3 Georgia, "Times New Roman", serif !important; letter-spacing: .005em !important; text-transform: none !important; }
          .wood-footer-accordion-icon { display: block !important; width: 18px !important; height: 18px !important; color: #796B60 !important; }
          .wood-footer-column:not(.is-expanded) > a, .wood-footer-column:not(.is-expanded) > .wood-footer-contact-row { display: none !important; }
          .wood-footer-column > a { padding: 0 0 15px !important; font-size: 12px !important; font-weight: 400 !important; line-height: 1.7 !important; letter-spacing: .015em !important; color: #796B60 !important; }
          .wood-footer-contact { display: flex !important; flex-direction: column !important; gap: 0 !important; border: 0 !important; padding: 0 !important; }
          .wood-footer-contact .wood-footer-contact-row { display: flex !important; align-items: flex-start !important; gap: 22px !important; padding: 0 0 26px !important; color: #796B60 !important; font-size: 15px !important; line-height: 1.55 !important; overflow-wrap: anywhere !important; }
          .wood-footer-contact .wood-footer-contact-row svg { flex: 0 0 25px !important; width: 25px !important; height: 25px !important; margin-top: 0 !important; color: #B18A58 !important; }
          .wood-footer-contact .wood-footer-contact-row a { color: #796B60 !important; font-size: 15px !important; }
          .wood-footer-bottom { display: flex !important; flex-direction: column !important; gap: 18px !important; margin-top: 0 !important; padding: 28px 0 0 !important; border-top: 1px solid #DED2C3 !important; color: #796B60 !important; font-size: 12px !important; line-height: 1.7 !important; }
          .wood-footer-legal { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; width: 100% !important; gap: 0 !important; border-top: 1px solid #DED2C3 !important; }
          .wood-footer-legal a { display: flex !important; align-items: center !important; min-height: 82px !important; padding: 0 12px 0 0 !important; color: #796B60 !important; font-size: 14px !important; line-height: 1.4 !important; border-bottom: 1px solid #DED2C3 !important; }
          .wood-footer-legal a:nth-child(even) { padding-left: 16px !important; border-left: 1px solid #DED2C3 !important; }
          .wood-footer-legal a + a::before { display: none !important; }
        }
      `}</style>
      <footer className="wood-footer">
        <div className="wood-footer-main">
          <div className="wood-footer-brand-block">
            <Link to="/" className="wood-footer-brand" aria-label="Noorika home">
              <span className="wood-footer-fallback">NOORIKA</span>
            </Link>
            <p className="wood-footer-brand-note">TIMELESS ELEGANCE</p>
            <p className="wood-footer-tagline">Elegant jewellery for every occasion. Crafted with care, designed to be cherished.</p>
          </div>
          <nav className={`wood-footer-column${openFooterSection === 'explore' ? ' is-expanded' : ''}`} aria-label="Shop">
            <button type="button" className="wood-footer-kicker wood-footer-accordion-trigger" aria-expanded={openFooterSection === 'explore'} onClick={() => toggleFooterSection('explore')}><span>Shop</span><Plus size={15} className="wood-footer-accordion-icon" /></button>
            <div className={`wood-footer-shop-all${shopAllOpen ? ' is-open' : ''}`}>
              <button
                type="button"
                className="wood-footer-shop-all-trigger"
                aria-expanded={shopAllOpen}
                onClick={() => setShopAllOpen(value => !value)}
              >
                <span>Shop All</span><ChevronDown size={16} />
              </button>
              <div className="wood-footer-shop-dropdown">
                <Link to="/shop?category=Necklaces" onClick={() => setShopAllOpen(false)}>Necklaces</Link>
                <Link to="/shop?category=Earrings" onClick={() => setShopAllOpen(false)}>Earrings</Link>
                <Link to="/shop?category=Bracelets" onClick={() => setShopAllOpen(false)}>Bracelets</Link>
                <Link to="/shop?category=Bangles" onClick={() => setShopAllOpen(false)}>Bangles</Link>
                <Link to="/shop?category=Rings" onClick={() => setShopAllOpen(false)}>Rings</Link>
                <Link to="/shop?category=Mangalsutras" onClick={() => setShopAllOpen(false)}>Mangalsutras</Link>
              </div>
            </div>
            <Link to="/shop?collection=Everyday%20Wear">Everyday Wear</Link>
            <Link to="/shop?collection=Bridal">Bridal Collection</Link>
            <Link to="/shop?collection=Gold">Gold Collection</Link>
          </nav>
          <nav className={`wood-footer-column${openFooterSection === 'about' ? ' is-expanded' : ''}`} aria-label="About">
            <button type="button" className="wood-footer-kicker wood-footer-accordion-trigger" aria-expanded={openFooterSection === 'about'} onClick={() => toggleFooterSection('about')}><span>About</span><Plus size={15} className="wood-footer-accordion-icon" /></button>
            <Link to="/about">Our Story</Link>
            {!isBlogRoute && <Link to="/contact">Contact Us</Link>}
            <Link to="/blog">Blog</Link>
          </nav>
          <div className={`wood-footer-column wood-footer-contact${openFooterSection === 'contact' ? ' is-expanded' : ''}`}>
            <button type="button" className="wood-footer-kicker wood-footer-accordion-trigger" aria-expanded={openFooterSection === 'contact'} onClick={() => toggleFooterSection('contact')}><span>Get in Touch</span><Plus size={15} className="wood-footer-accordion-icon" /></button>
            <div className="wood-footer-contact-row"><MapPin size={21}/><span>H. No. 10, Gali No. 2,<br/>Sankarpuri, Pratap Vihar,<br/>Ghaziabad, Uttar Pradesh – 201009</span></div>
            <div className="wood-footer-contact-row"><PhoneCall size={21}/><a href="tel:+918796716902">+91 8796716902</a></div>
            <div className="wood-footer-contact-row"><FaWhatsapp size={21}/><a href="https://wa.me/918796716902" target="_blank" rel="noreferrer">+91 8796716902</a></div>
            <div className="wood-footer-contact-row"><Mail size={21}/><a href="mailto:noorikajwelesuv@gmail.com">noorikajwelesuv@gmail.com</a></div>
            <div className="wood-footer-contact-row"><FaInstagram size={21}/><a href="https://www.instagram.com/noorikajwelesu/" target="_blank" rel="noreferrer">@noorikajwelesu</a></div>
          </div>
        </div>
        <div className="wood-footer-bottom">
          <span>© {new Date().getFullYear()} NOORIKA. TIMELESS ELEGANCE.</span>
          <div className="wood-footer-legal">
            <a href="#" onClick={showUpdatingSoon}>Privacy Policy</a>
            <a href="#" onClick={showUpdatingSoon}>Terms &amp; Conditions</a>
            <a href="#" onClick={showUpdatingSoon}>Shipping</a>
            <a href="#" onClick={showUpdatingSoon}>Returns</a>
          </div>
        </div>
      </footer>
    </>
  )
}


// ============================================================
// SHARED IMAGE URL NORMALIZER + IN-MEMORY LOAD CACHE
// Keeps already-loaded product images visually ready when users
// navigate back from a product page to the listing.
// ============================================================

const noorikaLoadedImageUrls = new Set()

function normalizeNoorikaImageUrl(source) {
  if (!source) return ''
  if (typeof source === 'string') return source.trim()
  if (Array.isArray(source)) return normalizeNoorikaImageUrl(source[0])
  if (typeof source === 'object') {
    const value =
      source.secure_url || source.url || source.src ||
      source.imageUrl || source.image || source.thumbnailUrl ||
      source.publicUrl || source.path
    return typeof value === 'string' ? value.trim() : ''
  }
  return ''
}

function getNoorikaProductImages(product) {
  if (!product) return []
  const candidates = [
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    ...(Array.isArray(product.media) ? product.media : []),
    product.image,
    product.imageUrl,
    product.mainImage,
    product.featuredImage,
    product.thumbnail
  ]
  return [...new Set(candidates.map(normalizeNoorikaImageUrl).filter(Boolean))]
}

// Shared image component. A module-level cache prevents the shimmer
// from restarting after client-side navigation when an image is already loaded.
function StoreProductImage({
  src,
  alt = '',
  className = '',
  loading = 'lazy',
  priority = false,
  imageStyle = {},
  width = 600,
  sizes = '(max-width: 600px) 50vw, (max-width: 1024px) 33vw, 25vw',
  responsive = true
}) {
  const imageUrl = normalizeNoorikaImageUrl(src)
  const optimizedUrl = optimizeImageUrl(imageUrl, width)
  const srcSet = responsive ? buildSrcSet(imageUrl, width) : undefined
  const imgRef = useRef(null)
  const [status, setStatus] = useState(() => {
    if (!imageUrl) return 'error'
    return noorikaLoadedImageUrls.has(imageUrl) ? 'loaded' : 'loading'
  })

  useEffect(() => {
    if (!imageUrl) {
      setStatus('error')
      return
    }
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      noorikaLoadedImageUrls.add(imageUrl)
      setStatus('loaded')
    } else {
      setStatus(noorikaLoadedImageUrls.has(imageUrl) ? 'loaded' : 'loading')
    }
  }, [imageUrl])

  if (!imageUrl || status === 'error') {
    return (
      <span className={`store-product-image-fallback ${className}`.trim()} role="img" aria-label={`${alt || 'Product'} image unavailable`}>
        <span>NOORIKA</span>
      </span>
    )
  }

  return (
    <span className={`store-product-image-frame ${className}`.trim()}>
      {status === 'loading' && <span className="store-product-image-placeholder" aria-hidden="true"><span>NOORIKA</span></span>}
      <img
        ref={imgRef}
        src={optimizedUrl}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={priority ? 'eager' : loading}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => {
          noorikaLoadedImageUrls.add(imageUrl)
          setStatus('loaded')
        }}
        onError={() => setStatus('error')}
        style={{ opacity: status === 'loaded' ? 1 : 0, ...imageStyle }}
      />
    </span>
  )
}

// CATEGORY / INTERNAL SHOP CARD — matches the compact editorial card shown in the reference.
function ShopProductCard({ product }) {
  const { add, wish, toggleWish } = useStore()
  const [added, setAdded] = useState(false)
  const productId = product.id || product._id
  const liked = wish.includes(productId)
  const image = product.image || product.images?.[0] || ''
  const oldPrice = Number(product.old || product.compareAtPrice || 0)
  const price = Number(product.price || 0)

  const handleAdd = event => {
    event.preventDefault()
    event.stopPropagation()
    if (isAdminPreviewMode()) {
      window.alert('Admin Preview Mode: adding products to cart is disabled.')
      return
    }
    if (Number(product.stock ?? 0) <= 0) return
    add(product)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 900)
    window.dispatchEvent(new CustomEvent('xaaj:cart-added'))
  }

  return (
    <article className="wood-shop-product-card">
      <div className="wood-shop-product-media">
        <Link to={`/product/${product.slug}`} className="wood-shop-product-image-link" aria-label={`View ${product.name}`}>
          <StoreProductImage src={image} alt={product.name} loading="lazy" />
        </Link>
        {(product.tag || product.isNew) && <span className="wood-shop-product-tag">{product.tag || 'NEW'}</span>}
        <button
          type="button"
          className={`wood-shop-product-heart${liked ? ' is-liked' : ''}`}
          onClick={event => { event.preventDefault(); event.stopPropagation(); if (productId) toggleWish(productId) }}
          aria-label={liked ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={liked}
        >
          <Heart size={18} strokeWidth={1.5} fill={liked ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className={`wood-shop-product-add${added ? ' is-added' : ''}`}
          onClick={handleAdd}
          disabled={Number(product.stock ?? 0) <= 0}
          aria-label={Number(product.stock ?? 0) <= 0 ? 'Out of stock' : `Add ${product.name} to cart`}
        >
          {Number(product.stock ?? 0) <= 0 ? <span>—</span> : added ? <Check size={17} /> : <Plus size={17} />}
        </button>
      </div>
      <div className="wood-shop-product-copy">
        {product.category && <span className="wood-shop-product-category">{product.category}</span>}
        <Link to={`/product/${product.slug}`} className="wood-shop-product-name">{product.name}</Link>
        <div className="wood-shop-product-price">
          <strong>{money(price)}</strong>
          {oldPrice > price && (
            <span className="wood-shop-product-mrp">
              <del>{money(oldPrice)}</del>
              <small>MRP</small>
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

const NOORIKA_SHOP_CARD_CSS = `
.wood-shop-page .wood-shop-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: 20px;
  row-gap: 42px;
  align-items: start;
}
.wood-shop-page .wood-shop-product-card { min-width: 0; color: #292823; }
.wood-shop-page .wood-shop-product-media {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: #e9e4dc;
}
.wood-shop-page .wood-shop-product-image-link { position: absolute; inset: 0; display: block; overflow: hidden; }
.wood-shop-page .wood-shop-product-image-link img {
  display: block; width: 100%; height: 100%; object-fit: cover;
  transition: opacity .35s ease, transform .65s cubic-bezier(.2,.7,.2,1);
}
.wood-shop-page .wood-shop-product-image-link .wood-shop-product-hover-image {
  position: absolute; inset: 0; opacity: 0;
}
.wood-shop-page .wood-shop-product-media:hover .wood-shop-product-image-link > img:first-child { transform: scale(1.035); }
.wood-shop-page .wood-shop-product-media:hover .wood-shop-product-image-link .wood-shop-product-hover-image { opacity: 1; }
.wood-shop-page .wood-shop-product-tag {
  position: absolute; z-index: 2; top: 10px; left: 10px; padding: 7px 9px;
  background: #fbf9f5; color: #39342d; font: 600 8px/1 var(--wood-sans);
  letter-spacing: .12em; text-transform: uppercase;
}
.wood-shop-page .wood-shop-product-heart {
  position: absolute; z-index: 3; top: 10px; right: 10px; display: grid; place-items: center;
  width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%;
  color: #302d27; background: rgba(251,249,245,.94); cursor: pointer;
  transition: transform .2s ease, background .2s ease, color .2s ease;
}
.wood-shop-page .wood-shop-product-heart:hover { transform: scale(1.06); }
.wood-shop-page .wood-shop-product-heart.is-liked { color: #8b442d; }
.wood-shop-page .wood-shop-product-add {
  position: absolute; z-index: 3; right: 10px; bottom: 10px; display: grid; place-items: center;
  width: 38px; height: 38px; padding: 0; border: 0; background: rgba(251,249,245,.97);
  color: #292823; cursor: pointer; transition: background .2s ease, color .2s ease;
}
.wood-shop-page .wood-shop-product-add:hover, .wood-shop-page .wood-shop-product-add.is-added { background: #29372e; color: #fffaf3; }
.wood-shop-page .wood-shop-product-add:disabled { cursor: not-allowed; opacity: .55; }
.wood-shop-page .wood-shop-product-copy { padding-top: 12px; display: grid; gap: 6px; }
.wood-shop-page .wood-shop-product-category {
  color: #92897d; font: 500 8px/1.3 var(--wood-sans); letter-spacing: .15em; text-transform: uppercase;
}
.wood-shop-page .wood-shop-product-name {
  display: block; width: fit-content; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
  color: #292823; text-decoration: none; white-space: nowrap;
  font: 400 14px/1.45 var(--wood-serif, Georgia, serif);
}
.wood-shop-page .wood-shop-product-name:hover { text-decoration: underline; text-underline-offset: 3px; }
.wood-shop-page .wood-shop-product-price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 9px; margin-top: 1px; }
.wood-shop-page .wood-shop-product-price strong { color: #292823; font: 500 15px/1.4 var(--wood-sans); }
.wood-shop-page .wood-shop-product-mrp { display: inline-flex; align-items: baseline; gap: 6px; color: #81786e; }
.wood-shop-page .wood-shop-product-price del { color: #81786e; font: 400 13px/1.4 var(--wood-sans); text-decoration: none; }
.wood-shop-page .wood-shop-product-mrp small { font: 400 11px/1.4 var(--wood-sans); letter-spacing: .04em; }
.wood-shop-page 
@media (max-width: 900px) {
  .wood-shop-page .wood-shop-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 30px 15px; }
}
@media (max-width: 600px) {
  .wood-shop-page .wood-shop-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px 11px; }
  .wood-shop-page .wood-shop-product-tag { top: 7px; left: 7px; padding: 6px 7px; font-size: 7px; }
  .wood-shop-page .wood-shop-product-heart { top: 7px; right: 7px; width: 31px; height: 31px; }
  .wood-shop-page .wood-shop-product-add { right: 7px; bottom: 7px; width: 34px; height: 34px; }
  .wood-shop-page .wood-shop-product-copy { padding-top: 9px; gap: 5px; }
  .wood-shop-page .wood-shop-product-name { font-size: 12px; }
  .wood-shop-page .wood-shop-product-price strong { font-size: 13px; }
  .wood-shop-page .wood-shop-product-mrp { gap: 4px; }
  .wood-shop-page .wood-shop-product-price del { font-size: 11px; }
  .wood-shop-page .wood-shop-product-mrp small { font-size: 10px; }
  .wood-shop-page .wood-shop-product-description { font-size: 11px; line-height: 1.55; }
}
`

// SHOP PAGE
// ============================================================

function Shop() {
  const { products: liveProducts } = useStore()
  const location = useLocation()
  const query = new URLSearchParams(location.search)
  const [sort, setSort] = useState('best-selling')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [priceFilter, setPriceFilter] = useState('all')
  const [productTypeFilter, setProductTypeFilter] = useState('')
  const [mobilePanel, setMobilePanel] = useState(null)
  const category = query.get('category') || ''
  const search = query.get('search') || ''

  const shopCategories = [
    { label: 'All Jewellery', value: '' },
    { label: 'Necklaces', value: 'Necklaces' },
    { label: 'Earrings', value: 'Earrings' },
    { label: 'Bracelets', value: 'Bracelets' },
    { label: 'Bangles', value: 'Bangles' },
    { label: 'Rings', value: 'Rings' },
    { label: 'Mangalsutras', value: 'Mangalsutras' }
  ]

  const normalized = value => String(value || '').trim().toLowerCase()
  const categoryMatches = (product, selected) => {
    if (!selected) return true
    const target = normalized(selected)
    const fields = [
      product.category, product.room, product.collection,
      product.subcategory, product.type, product.name
    ].map(normalized).filter(Boolean)
    if (fields.some(value => value.includes(target))) return true

    const aliases = {
      'living room': ['living', 'sofa', 'chair', 'coffee table', 'sideboard', 'lounge'],
      'sofas & chairs': ['sofa', 'chair', 'armchair', 'lounge'],
      'dining': ['dining', 'dining table', 'dining chair'],
      'bedroom': ['bedroom', 'bed', 'nightstand', 'dresser'],
      'tables': ['table', 'desk', 'coffee table', 'side table'],
      'storage': ['storage', 'cabinet', 'sideboard', 'shelf', 'bookcase']
    }
    return (aliases[target] || []).some(alias =>
      fields.some(value => value.includes(alias))
    )
  }

  const originalProducts = Array.isArray(liveProducts) ? liveProducts : []
  let list = originalProducts.filter(product => {
    const matchesCategory = categoryMatches(product, category)
    const matchesSearch = !search || normalized(product.name).includes(normalized(search)) ||
      normalized(product.description || product.desc || product.shortDescription).includes(normalized(search))
    const stock = Number(product.stock ?? 0)
    const matchesAvailability = availabilityFilter === 'all' ||
      (availabilityFilter === 'in-stock' && stock > 0) ||
      (availabilityFilter === 'out-of-stock' && stock <= 0)
    const price = Number(product.price || 0)
    const matchesPrice = priceFilter === 'all' ||
      (priceFilter === 'under-500' && price < 500) ||
      (priceFilter === '500-1000' && price >= 500 && price <= 1000) ||
      (priceFilter === '1000-2000' && price > 1000 && price <= 2000) ||
      (priceFilter === 'over-2000' && price > 2000)
    const matchesProductType = !productTypeFilter || categoryMatches(product, productTypeFilter)
    return matchesCategory && matchesSearch && matchesAvailability && matchesPrice && matchesProductType
  })

  // Keep the default catalogue order for Featured / Most relevant. For the other
  // options, sort a copy so the context's original product array is never mutated.
  const numericValue = (...values) => {
    for (const value of values) {
      const number = Number(value)
      if (value !== undefined && value !== null && value !== '' && Number.isFinite(number)) return number
    }
    return 0
  }
  const dateValue = product => {
    const raw = product.createdAt || product.created_at || product.dateAdded || product.publishedAt || product.created || product.updatedAt || product.updated_at
    const parsed = raw ? new Date(raw).getTime() : 0
    return Number.isFinite(parsed) ? parsed : 0
  }
  const soldValue = product => numericValue(
    product.totalSold, product.soldCount, product.unitsSold, product.salesCount,
    product.ordersCount, product.orderCount, product.sales, product.popularity
  )

  switch (sort) {
    case 'best-selling':
      list = [...list].sort((a, b) => soldValue(b) - soldValue(a))
      break
    case 'title-asc':
      list = [...list].sort((a, b) => String(a.name || a.title || '').localeCompare(String(b.name || b.title || ''), 'en', { sensitivity: 'base' }))
      break
    case 'title-desc':
      list = [...list].sort((a, b) => String(b.name || b.title || '').localeCompare(String(a.name || a.title || ''), 'en', { sensitivity: 'base' }))
      break
    case 'low':
      list = [...list].sort((a, b) => numericValue(a.price) - numericValue(b.price))
      break
    case 'high':
      list = [...list].sort((a, b) => numericValue(b.price) - numericValue(a.price))
      break
    case 'relevant':
    case 'featured':
    default:
      // Keep API/catalogue order as the source of Featured and Most relevant.
      break
  }

  const activeFilterCount = [availabilityFilter !== 'all', priceFilter !== 'all', Boolean(productTypeFilter)].filter(Boolean).length
  const clearShopFilters = () => { setAvailabilityFilter('all'); setPriceFilter('all'); setProductTypeFilter('') }
  const heading = category || (search ? `Search: ${search}` : 'Jewellery for every occasion')

  return (
    <>
      <style>{`${NOORIKA_SHOP_CARD_CSS}
        /* Keep every fragrance collection/category page clean white. */
        main.wood-shop-page,
        main.wood-shop-page > .wrap,
        .wood-shop-page .breadcrumbs,
        .wood-shop-page .shop-title,
        .wood-shop-page .wood-shop-filters,
        .wood-shop-page .wood-shop-result-count,
        .wood-shop-page .wood-shop-grid {
          background-color: #ffffff !important;
        }
        main.wood-shop-page {
          background: #ffffff !important;
          color: #292823;
        }
        .wood-shop-page .wood-shop-product-media {
          background: #ffffff !important;
        }
        .store-product-image-frame,
        .store-product-image-fallback {
          position: relative;
          display: block;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
          background: #f2ede6;
        }
        .store-product-image-frame > img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: opacity .25s ease;
        }
        .store-product-image-placeholder,
        .store-product-image-fallback {
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(110deg, #eee7de 8%, #faf6f0 20%, #e9dfd3 34%, #eee7de 52%);
          background-size: 220% 100%;
          animation: noorika-product-image-shimmer 1.5s ease-in-out infinite;
        }
        .store-product-image-placeholder {
          position: absolute;
          inset: 0;
          z-index: 1;
        }
        .store-product-image-placeholder span,
        .store-product-image-fallback span {
          color: #8b7157;
          font: 600 10px/1 Arial, sans-serif;
          letter-spacing: .28em;
        }
        @keyframes noorika-product-image-shimmer {
          0% { background-position: 100% 0; }
          100% { background-position: -120% 0; }
        }
        .wood-shop-product-image-link .store-product-image-frame,
        .wood-shop-product-image-link .store-product-image-fallback {
          position: absolute;
          inset: 0;
        }
        .wood-shop-product-image-link .wood-shop-product-hover-image {
          z-index: 1;
          opacity: 0;
        }
        .wood-shop-product-image-link .wood-shop-product-hover-image > img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .product-image-link .store-product-image-frame,
        .product-image-link .store-product-image-fallback {
          position: absolute;
          inset: 0;
        }
        .product-image-link .product-image-secondary {
          z-index: 1;
          opacity: 0;
        }
        .product-image-link .product-image-secondary > img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .product-image-link .product-image-primary > img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .wood-shop-page .wood-shop-toolbar {
          display:flex; align-items:center; justify-content:space-between; gap:24px;
          padding:22px 0; margin:10px 0 20px; border-top:0;
          border-bottom:1px solid #e5e1dc; background:#fff;
        }
        .wood-shop-page .wood-shop-filter-controls {
          display:flex; align-items:center; flex-wrap:wrap; gap:clamp(14px,2.8vw,42px);
        }
        .wood-shop-page .wood-shop-filter-caption,
        .wood-shop-page .wood-shop-sort-caption {
          color:#6d6a66; font:400 14px/1.4 var(--wood-sans,Arial,sans-serif); white-space:nowrap;
        }
        .wood-shop-page .wood-shop-filter-field,
        .wood-shop-page .wood-shop-sort-label {
          display:flex; align-items:center; gap:12px; min-width:0;
        }
        .wood-shop-page .wood-shop-filter-field select,
        .wood-shop-page .wood-shop-sort-label select {
          appearance:auto; -webkit-appearance:menulist; min-width:100px; max-width:190px;
          border:0; border-bottom:1px solid transparent; border-radius:0; padding:7px 4px;
          background:#fff; color:#34312d; font:400 14px/1.4 var(--wood-sans,Arial,sans-serif);
          cursor:pointer; outline-offset:3px;
        }
        .wood-shop-page .wood-shop-sort-label { margin-left:auto; gap:14px; }
        .wood-shop-page .wood-shop-sort-label select { min-width:145px; border-bottom-color:#bdb7af; }
        .wood-shop-page .wood-shop-toolbar-count { color:#77716a; font:400 14px/1.4 var(--wood-sans,Arial,sans-serif); white-space:nowrap; }
        @media(max-width:760px) {
          .wood-shop-page .wood-shop-toolbar { align-items:flex-start; flex-direction:column; gap:15px; padding:16px 0; }
          .wood-shop-page .wood-shop-filter-controls { width:100%; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 16px; }
          .wood-shop-page .wood-shop-filter-field { display:flex; flex-direction:column; align-items:flex-start; gap:4px; }
          .wood-shop-page .wood-shop-filter-field select { width:100%; max-width:none; border-bottom:1px solid #d8d2ca; padding:8px 0; }
          .wood-shop-page .wood-shop-sort-label { width:100%; margin-left:0; justify-content:space-between; }
          .wood-shop-page .wood-shop-sort-label select { flex:1; max-width:none; text-align:right; }
          .wood-shop-page .wood-shop-toolbar-count { align-self:flex-end; }
        }

        /* Final mobile Shop filter layout override */
        @media (max-width: 760px) {
          .wood-shop-page .wood-shop-toolbar {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 16px !important;
            width: 100% !important;
            padding: 16px 0 !important;
            box-sizing: border-box !important;
          }
          .wood-shop-page .wood-shop-filter-controls {
            display: grid !important;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            gap: 14px !important;
            width: 100% !important;
            min-width: 0 !important;
          }
          .wood-shop-page .wood-shop-filter-caption {
            grid-column: 1 / -1 !important;
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
          }
          .wood-shop-page .wood-shop-availability-field {
            grid-column: 1 / -1 !important;
          }
          .wood-shop-page .wood-shop-filter-field {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 5px !important;
            width: 100% !important;
            min-width: 0 !important;
            margin: 0 !important;
            box-sizing: border-box !important;
          }
          .wood-shop-page .wood-shop-filter-field > span {
            display: block !important;
            font-size: 12px !important;
            line-height: 1.4 !important;
            color: #716b62 !important;
          }
          .wood-shop-page .wood-shop-filter-field select {
            width: 100% !important;
            min-width: 0 !important;
            max-width: none !important;
            padding: 9px 4px 9px 0 !important;
            border: 0 !important;
            border-bottom: 1px solid #d8d2ca !important;
            border-radius: 0 !important;
            background: #fff !important;
            font-size: 13px !important;
            text-align: left !important;
            box-sizing: border-box !important;
          }
          .wood-shop-page .wood-shop-sort-label {
            display: grid !important;
            grid-template-columns: auto minmax(0, 1fr) !important;
            align-items: center !important;
            gap: 12px !important;
            width: 100% !important;
            min-width: 0 !important;
            margin: 0 !important;
            justify-content: initial !important;
            box-sizing: border-box !important;
          }
          .wood-shop-page .wood-shop-sort-label select {
            width: 100% !important;
            min-width: 0 !important;
            max-width: none !important;
            flex: initial !important;
            padding: 10px 4px 10px 0 !important;
            border: 0 !important;
            border-bottom: 1px solid #bdb7af !important;
            font-size: 13px !important;
            text-align: right !important;
            box-sizing: border-box !important;
          }
          .wood-shop-page .wood-shop-toolbar-count {
            align-self: flex-end !important;
            margin: 0 !important;
            font-size: 12px !important;
          }
        }
        .wood-shop-mobile-controls { display:none; }
        .wood-shop-sheet-backdrop { display:none; }
        @media (max-width:760px) {
          .wood-shop-page .wood-shop-toolbar { display:block !important; padding:0 !important; margin:12px 0 20px !important; border:0 !important; background:transparent !important; }
          .wood-shop-page .wood-shop-filter-controls,
          .wood-shop-page .wood-shop-sort-label,
          .wood-shop-page .wood-shop-toolbar > .wood-shop-toolbar-count { display:none !important; }
          .wood-shop-page .wood-shop-mobile-controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; align-items:center; width:100%; }
          .wood-shop-page .wood-shop-mobile-control { display:flex; align-items:center; justify-content:center; gap:8px; min-width:0; min-height:44px; padding:10px 12px; border:1px solid #ded8ce; border-radius:2px; background:#fff; color:#292823; font:500 12px/1.3 var(--wood-sans,Arial,sans-serif); cursor:pointer; }
          .wood-shop-page .wood-shop-mobile-control span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
          .wood-shop-page .wood-shop-mobile-count { grid-column:1/-1; padding-top:2px; color:#77716a; font:400 11px/1.4 var(--wood-sans,Arial,sans-serif); text-align:right; }
          .wood-shop-sheet-backdrop { position:fixed; inset:0; z-index:12000; display:flex; align-items:flex-end; justify-content:center; padding:0; background:rgba(25,23,20,.42); }
          .wood-shop-mobile-sheet { width:100%; max-width:560px; max-height:min(82vh,720px); overflow:auto; padding:10px 20px calc(20px + env(safe-area-inset-bottom)); background:#fff; color:#292823; border-radius:16px 16px 0 0; box-shadow:0 -12px 40px rgba(20,18,15,.12); box-sizing:border-box; animation:wood-shop-sheet-rise .22s ease-out; }
          .wood-shop-sheet-handle { width:38px; height:4px; border-radius:99px; margin:0 auto 16px; background:#d8d2ca; }
          .wood-shop-sheet-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:0 0 16px; border-bottom:1px solid #eee9e2; }
          .wood-shop-sheet-header h2 { margin:0; font:400 25px/1.2 var(--wood-serif,Georgia,serif); }
          .wood-shop-sheet-close { display:grid; place-items:center; width:36px; height:36px; border:0; border-radius:50%; background:#f7f4ef; color:#292823; }
          .wood-shop-sheet-filter-list { display:grid; gap:0; }
          .wood-shop-sheet-field { display:grid; gap:9px; padding:18px 0; border-bottom:1px solid #eee9e2; }
          .wood-shop-sheet-field span { color:#716b62; font-size:12px; }
          .wood-shop-sheet-field select { width:100%; min-height:42px; padding:8px 4px; border:0; border-bottom:1px solid #d8d2ca; border-radius:0; background:#fff; color:#292823; font:400 14px/1.4 var(--wood-sans,Arial,sans-serif); }
          .wood-shop-sheet-actions { display:grid; grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr); gap:10px; padding-top:18px; }
          .wood-shop-sheet-clear,.wood-shop-sheet-apply { min-height:46px; padding:12px; border:1px solid #292823; border-radius:2px; font:500 12px/1.3 var(--wood-sans,Arial,sans-serif); }
          .wood-shop-sheet-clear { background:#fff; color:#292823; }
          .wood-shop-sheet-apply { background:#292823; color:#fff; }
          .wood-shop-sheet-sort-list { padding-top:4px; }
          .wood-shop-sheet-sort-option { display:flex; align-items:center; justify-content:space-between; gap:12px; width:100%; min-height:50px; padding:14px 2px; border:0; border-bottom:1px solid #eee9e2; background:#fff; color:#292823; text-align:left; font:400 14px/1.4 var(--wood-sans,Arial,sans-serif); }
          .wood-shop-sheet-sort-option.is-selected { font-weight:600; }
          .wood-shop-sheet-sort-option.is-selected svg { color:#8b7157; }
          .wood-shop-page .wood-shop-product-image-link img { transition:none !important; transform:none !important; }
          .wood-shop-page .wood-shop-product-media:hover .wood-shop-product-image-link > img:first-child { transform:none !important; }
        }
        @keyframes wood-shop-sheet-rise { from { transform:translateY(24px); opacity:.7; } to { transform:translateY(0); opacity:1; } }
      `}</style>
      <Header />
      <main className="page wood-shop-page">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link><span>/</span><span>Shop</span>
            {category && <><span>/</span><span>{category}</span></>}
          </div>

          <div className="shop-title wood-shop-title">
            <div>
              <span className="eyebrow">NOORIKA COLLECTION</span>
              <h1>{heading}</h1>
              <p>Discover timeless jewellery for every occasion, thoughtfully selected to make every moment unforgettable.</p>
            </div>
          </div>

          <section className="wood-shop-toolbar" aria-label="Filter and sort products">
            <div className="wood-shop-mobile-controls">
              <button type="button" className="wood-shop-mobile-control" onClick={() => setMobilePanel('filters')} aria-haspopup="dialog" aria-expanded={mobilePanel === 'filters'}>
                <SlidersHorizontal size={16} strokeWidth={1.6} />
                <span>Filter{activeFilterCount ? ` (${activeFilterCount})` : ''}</span>
              </button>
              <button type="button" className="wood-shop-mobile-control" onClick={() => setMobilePanel('sort')} aria-haspopup="dialog" aria-expanded={mobilePanel === 'sort'}>
                <ArrowUpDown size={16} strokeWidth={1.6} />
                <span>{({ 'best-selling': 'Best selling', featured: 'Featured', relevant: 'Relevant', 'title-asc': 'A–Z', 'title-desc': 'Z–A', low: 'Price: low to high', high: 'Price: high to low' })[sort] || 'Sort'}</span>
                <ChevronDown size={14} />
              </button>
              <span className="wood-shop-mobile-count">{list.length} {list.length === 1 ? 'product' : 'products'}</span>
            </div>
            <div className="wood-shop-filter-controls">
              <span className="wood-shop-filter-caption">Filter:</span>
              <label className="wood-shop-filter-field wood-shop-availability-field">
                <span>Availability</span>
                <select value={availabilityFilter} onChange={event => setAvailabilityFilter(event.target.value)} aria-label="Filter by availability">
                  <option value="all">All</option>
                  <option value="in-stock">In stock</option>
                  <option value="out-of-stock">Out of stock</option>
                </select>
              </label>
              <label className="wood-shop-filter-field">
                <span>Price</span>
                <select value={priceFilter} onChange={event => setPriceFilter(event.target.value)} aria-label="Filter by price">
                  <option value="all">All prices</option>
                  <option value="under-500">Under ₹500</option>
                  <option value="500-1000">₹500–₹1,000</option>
                  <option value="1000-2000">₹1,001–₹2,000</option>
                  <option value="over-2000">Over ₹2,000</option>
                </select>
              </label>
              <label className="wood-shop-filter-field">
                <span>Product type</span>
                <select value={productTypeFilter} onChange={event => setProductTypeFilter(event.target.value)} aria-label="Filter by product type">
                  <option value="">All types</option>
                  {shopCategories.filter(item => item.value).map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
            </div>
            <label className="wood-shop-sort-label">
              <span className="wood-shop-sort-caption">Sort by:</span>
              <select value={sort} onChange={event => setSort(event.target.value)} aria-label="Sort products">
                <option value="best-selling">Best selling</option>
                <option value="featured">Featured</option>
                <option value="relevant">Most relevant</option>
                <option value="title-asc">Alphabetically, A–Z</option>
                <option value="title-desc">Alphabetically, Z–A</option>
                <option value="low">Price, low to high</option>
                <option value="high">Price, high to low</option>
              </select>
            </label>
            <span className="wood-shop-toolbar-count">{list.length} {list.length === 1 ? 'product' : 'products'}</span>
          </section>

          {mobilePanel && (
            <div className="wood-shop-sheet-backdrop" onClick={() => setMobilePanel(null)}>
              <section className="wood-shop-mobile-sheet" role="dialog" aria-modal="true" aria-labelledby="wood-shop-sheet-title" onClick={event => event.stopPropagation()}>
                <div className="wood-shop-sheet-handle" aria-hidden="true" />
                <header className="wood-shop-sheet-header">
                  <h2 id="wood-shop-sheet-title">{mobilePanel === 'filters' ? 'Filters' : 'Sort by'}</h2>
                  <button type="button" className="wood-shop-sheet-close" onClick={() => setMobilePanel(null)} aria-label="Close panel"><X size={20} /></button>
                </header>
                {mobilePanel === 'filters' ? (
                  <div className="wood-shop-sheet-filter-list">
                    <label className="wood-shop-sheet-field">
                      <span>Availability</span>
                      <select value={availabilityFilter} onChange={event => setAvailabilityFilter(event.target.value)}>
                        <option value="all">All</option><option value="in-stock">In stock</option><option value="out-of-stock">Out of stock</option>
                      </select>
                    </label>
                    <label className="wood-shop-sheet-field">
                      <span>Price range</span>
                      <select value={priceFilter} onChange={event => setPriceFilter(event.target.value)}>
                        <option value="all">All prices</option><option value="under-500">Under ₹500</option><option value="500-1000">₹500–₹1,000</option><option value="1000-2000">₹1,001–₹2,000</option><option value="over-2000">Over ₹2,000</option>
                      </select>
                    </label>
                    <label className="wood-shop-sheet-field">
                      <span>Product type</span>
                      <select value={productTypeFilter} onChange={event => setProductTypeFilter(event.target.value)}>
                        <option value="">All types</option>{shopCategories.filter(item => item.value).map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                      </select>
                    </label>
                  </div>
                ) : (
                  <div className="wood-shop-sheet-sort-list">
                    {[
                      ['best-selling', 'Best selling'], ['featured', 'Featured'], ['relevant', 'Most relevant'],
                      ['title-asc', 'Alphabetically, A–Z'], ['title-desc', 'Alphabetically, Z–A'],
                      ['low', 'Price: low to high'], ['high', 'Price: high to low']
                    ].map(([value, label]) => (
                      <button type="button" key={value} className={`wood-shop-sheet-sort-option${sort === value ? ' is-selected' : ''}`} onClick={() => { setSort(value); setMobilePanel(null) }}>
                        <span>{label}</span>{sort === value && <Check size={18} />}
                      </button>
                    ))}
                  </div>
                )}
                {mobilePanel === 'filters' && (
                  <footer className="wood-shop-sheet-actions">
                    <button type="button" className="wood-shop-sheet-clear" onClick={clearShopFilters}>Clear all</button>
                    <button type="button" className="wood-shop-sheet-apply" onClick={() => setMobilePanel(null)}>Show {list.length} {list.length === 1 ? 'product' : 'products'}</button>
                  </footer>
                )}
              </section>
            </div>
          )}

          <div id="shop-products" className="product-grid shop-grid wood-shop-grid" style={{ scrollMarginTop: '120px' }}>
            {list.length ? list.map(product => (
              <ShopProductCard product={product} key={product.id || product._id || product.slug} />
            )) : (
              <div className="wood-shop-empty">
                <span className="eyebrow">A little room to explore</span>
                <h2>{search ? 'No jewellery found' : 'This collection is being curated'}</h2>
                <p>{search
                  ? 'Try another search term or browse all jewellery collections.'
                  : 'Discover necklaces, earrings, bracelets, bangles, rings and mangalsutras for every occasion.'}</p>
                <Link className="wood-shop-reset" to="/shop">Explore all jewellery <ArrowRight size={15} /></Link>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}


// ============================================================
// PRODUCT DETAILS PAGE
// ============================================================

function Product() {

  const {
    add,
    products: liveProducts
  } = useStore()
  const { pathname } = useLocation()

  // This app uses manual pathname routing (not <Route> components),
  // so useParams() cannot read /product/:id here.
  const slug = decodeURIComponent(
    pathname.split('/product/')[1] || ''
  )

  const [product, setProduct] = useState(null)
  const [loadingProduct, setLoadingProduct] = useState(true)
  const [selectedImage, setSelectedImage] = useState('')
  const [qty, setQty] = useState(1)
  const [detailCartPulse, setDetailCartPulse] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadProduct() {
      if (!slug) {
        setProduct(null)
        setLoadingProduct(false)
        return
      }

      setLoadingProduct(true)

      try {
        // Always fetch the exact product by slug. This also works
        // when the user opens/refreses the product URL directly.
        const result = await productService.get(slug)
        const raw = result?.data?.product || result?.product || result?.data || result

        if (cancelled) return

        if (!raw || typeof raw !== 'object') {
          setProduct(null)
          return
        }

        const productImages = getNoorikaProductImages(raw)

        setProduct({
          ...raw,
          id: raw._id || raw.id,
          image: productImages[0] || '',
          images: productImages,
          old: raw.mrp ?? raw.compareAtPrice ?? null,
          tag: raw.tags?.[0] || 'New',
          rating: Number(raw.rating || 0),
          reviews: Number(raw.reviewCount || 0),
          reviewCount: Number(raw.reviewCount || 0)
        })

        setSelectedImage(productImages[0] || '')
      } catch (error) {
        if (!cancelled) {
          console.error('Product load error:', error)
          setProduct(null)
        }
      } finally {
        if (!cancelled) setLoadingProduct(false)
      }
    }

    loadProduct()

    return () => {
      cancelled = true
    }
  }, [slug])

  const relatedProducts = liveProducts
    .filter(item => {
      const sameCategory =
        String(item.category || '').toLowerCase() ===
        String(product?.category || '').toLowerCase()

      const differentProduct =
        String(item.id || item._id) !==
        String(product?.id || product?._id)

      return sameCategory && differentProduct
    })
    .slice(0, 4)

  if (loadingProduct) {
    return (
      <>
        <Header />

        <main className="page">
          <div className="wrap narrow">
            <span className="eyebrow">
              Product
            </span>

            <h1>
              Loading product...
            </h1>

            <p className="lead">
              Please wait while we load the product details.
            </p>
          </div>
        </main>

        <Footer />
      </>
    )
  }

  if (!product) {
    return (
      <>
        <Header />

        <main className="page">
          <div className="wrap narrow">
            <span className="eyebrow">
              Product
            </span>

            <h1>
              Product not found
            </h1>

            <p className="lead">
              This product may be unavailable or the link may be incorrect.
            </p>

            <Button to="/shop">
              Back to shop
            </Button>
          </div>
        </main>

        <Footer />
      </>
    )
  }

  return (
    <>
      <Header />
      <style>{`
        .product-detail-page, .product-detail-page .wrap { background: #fff !important; }
        .product-detail-page { color: #211811; }
        .product-detail-page .detail-image { background: #fff !important; overflow: hidden; }
        .product-detail-page .detail-image .store-product-image-frame,
        .product-detail-page .detail-image .store-product-image-fallback {
          display: block; width: 100%; height: 100%; min-height: 320px; overflow: hidden;
          background: #f5f0e9;
        }
        .product-detail-page .detail-image .store-product-image-frame > img {
          display: block; width: 100%; height: 100%; min-height: 320px;
          object-fit: contain; background: #fff;
        }
        .product-detail-page .detail-image .store-product-image-placeholder {
          position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
        }
        .product-detail-page .breadcrumbs { background: #fff !important; }
      `}</style>

      <main className="page product-detail-page">
        <div className="wrap">

          {/* Breadcrumbs */}
          <div className="breadcrumbs">
            Home
            <span>/</span>
            Shop
            <span>/</span>
            {product.name}
          </div>

          {/* Product Details */}
          <div className="detail">

            {/* Product Images */}
            <div>
              <div
                className="detail-image"
                style={{
                  position: 'relative',
                  marginBottom: '14px'
                }}
              >
                <StoreProductImage
                  src={selectedImage || product.images?.[0] || product.image}
                  alt={product.name}
                  loading="eager"
                  priority
                  width={1000}
                  sizes="(max-width: 900px) 100vw, 50vw"
                />
              </div>

              {/* Thumbnail Gallery */}
              {product.images?.length > 1 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 88px))',
                    gap: '10px'
                  }}
                >
                  {product.images.map((image, index) => (
                    <button
                      type="button"
                      key={`${image}-${index}`}
                      onClick={() => setSelectedImage(image)}
                      aria-label={`View product image ${index + 1}`}
                      style={{
                        padding: 0,
                        border: image === selectedImage
                          ? '2px solid currentColor'
                          : '1px solid #ddd',
                        background: 'transparent',
                        cursor: 'pointer',
                        aspectRatio: '1 / 1',
                        overflow: 'hidden'
                      }}
                    >
                      <StoreProductImage
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        loading="lazy"
                        width={160}
                        sizes="88px"
                        imageStyle={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Information */}
            <div className="detail-copy">

              <span className="eyebrow">
                {product.category}
              </span>

              <h1>
                {product.name}
              </h1>

              {/* Rating */}
              <Rating
                rating={Number(product.rating) || 0}
                reviews={Number(
                  product.reviewCount ??
                  product.reviews ??
                  0
                )}
              />

              {/* Selling Price + MRP */}
              <div className="detail-price">
                <strong>
                  {money(product.price)}
                </strong>

                {Number(product.old || 0) > Number(product.price || 0) && (
                  <del style={{ marginLeft: '10px' }}>
                    MRP {money(product.old)}
                  </del>
                )}
              </div>

              {/* Main Product Description */}
              <p>
                {product.description ||
                  product.desc ||
                  'Beautifully crafted for everyday use.'}
              </p>

              <hr />

              {/* Quantity */}
              <label>
                Quantity
              </label>

              <div className="quantity">
                <button
                  type="button"
                  onClick={() =>
                    setQty(Math.max(1, qty - 1))
                  }
                >
                  <Minus size={15} />
                </button>

                <span>
                  {qty}
                </span>

                <button
                  type="button"
                  onClick={() => setQty(qty + 1)}
                >
                  <Plus size={15} />
                </button>
              </div>

              {/* Add To Cart — reference-style button with premium animation */}
              <button
                type="button"
                className={`detail-add-button ${
                  detailCartPulse ? 'detail-add-success' : ''
                }`}
                onClick={event => {
                  event.preventDefault()

                  if (isAdminPreviewMode()) {
                    window.alert(
                      'Admin Preview Mode: adding products to cart is disabled.'
                    )
                    return
                  }

                  for (let i = 0; i < qty; i++) {
                    add(product)
                  }

                  // Premium image-to-cart animation.
                  const image = document.querySelector('.detail-image img')
                  const cartTarget = document.querySelector(
                    '[data-xaaj-cart-target="true"]'
                  )
                  const imageRect = image?.getBoundingClientRect()
                  const cartRect = cartTarget?.getBoundingClientRect()

                  if (imageRect && cartRect) {
                    const flyingImage = image.cloneNode(true)
                    const startX = imageRect.left + imageRect.width / 2 - 30
                    const startY = imageRect.top + imageRect.height / 2 - 30
                    const endX = cartRect.left + cartRect.width / 2 - 30
                    const endY = cartRect.top + cartRect.height / 2 - 30

                    flyingImage.className = 'xaaj-flying-cart-image'
                    flyingImage.style.left = `${startX}px`
                    flyingImage.style.top = `${startY}px`
                    flyingImage.style.setProperty('--xaaj-x', `${endX - startX}px`)
                    flyingImage.style.setProperty('--xaaj-y', `${endY - startY}px`)

                    document.body.appendChild(flyingImage)
                    flyingImage.addEventListener(
                      'animationend',
                      () => flyingImage.remove(),
                      { once: true }
                    )
                  }

                  window.dispatchEvent(new CustomEvent('xaaj:cart-added'))
                  setDetailCartPulse(true)
                  window.setTimeout(() => setDetailCartPulse(false), 650)
                }}
              >
                <span className="detail-add-label">
                  ADD TO CART
                </span>
                <span className="detail-add-shine" aria-hidden="true" />
              </button>

              {/* Product Information Accordions */}
              <div
                className="faq-list"
                style={{ marginTop: '28px' }}
              >
                <details open>
                  <summary>
                    Description
                  </summary>
                  <p>
                    {product.description ||
                      product.desc ||
                      'Beautifully crafted for everyday use.'}
                  </p>
                </details>

                <details>
                  <summary>
                    Product Details &amp; Care
                  </summary>
                  <p style={{ whiteSpace: 'pre-line' }}>
                    {product.productDetails ||
                      'Product details and care instructions will be updated soon.'}
                  </p>
                </details>

                <details>
                  <summary>
                    Shipping &amp; Payment
                  </summary>
                  <p style={{ whiteSpace: 'pre-line' }}>
                    {product.shippingPayment ||
                      'Secure online payments. Shipping details will be provided at checkout.'}
                  </p>
                </details>

                <details>
                  <summary>
                    Return &amp; Exchange
                  </summary>
                  <p style={{ whiteSpace: 'pre-line' }}>
                    {product.returnExchange ||
                      'Return and exchange information will be updated soon.'}
                  </p>
                </details>
              </div>

              <div className="detail-note">
                Free shipping on orders of $100 or more
                <br />
              Secure packaging · 48-hour damage reporting
              </div>

            </div>

          </div>

          {relatedProducts.length > 0 && (
            <section
              className="wrap"
              style={{
                marginTop: '90px',
                marginBottom: '30px'
              }}
            >
              <SectionHeading
                eyebrow="You may also like"
                title="Related products"
              />

              <div className="product-grid">
                {relatedProducts.map(relatedProduct => (
                  <ProductCard
                    key={relatedProduct.id || relatedProduct._id}
                    product={relatedProduct}
                  />
                ))}
              </div>
            </section>
          )}

        </div>
      </main>

      <Footer />
    </>
  )
}

// ============================================================
// CART / WISHLIST PAGE
// ============================================================

function Cart({
  wishlist = false
}) {
  const {
    products: liveProducts,
    cart,
    remove,
    change,
    total,
    wish,
    toggleWish,
    add
  } = useStore()

  const items = wishlist
    ? liveProducts.filter(product => wish.includes(product.id || product._id))
    : cart

  const getProduct = item =>
    liveProducts.find(
      product =>
        String(product.id || product._id) === String(item.id || item._id)
    ) || item

  const getProductUrl = item => {
    const product = getProduct(item)
    const identifier = product.slug || item.slug || product.id || product._id
    return `/product/${encodeURIComponent(String(identifier || ''))}`
  }

  const shippingFee = total >= 1000 ? 0 : 99
  const grandTotal = total + shippingFee
  const freeShippingProgress = Math.min(100, (total / 1000) * 100)
  const remainingForFreeShipping = Math.max(0, 1000 - total)

  return (
    <>
      <Header />

      <main className={`page xaaj-cart-page ${wishlist ? 'xaaj-wishlist-page' : ''}`}>
        <div className="wrap">
          <div className="breadcrumbs">
            Home <span>/</span> {wishlist ? 'Wishlist' : 'Your cart'}
          </div>

          <header className="xaaj-cart-heading">
            <div>
              <span className="eyebrow">
                {wishlist ? 'Saved with intention' : 'Your selections'}
              </span>
              <h1>{wishlist ? 'Your wishlist' : 'Your cart'}</h1>
              <p>
                {wishlist
                  ? 'Pieces you loved enough to keep close.'
                  : 'A considered collection of pieces for your table.'}
              </p>
            </div>
            <div className="xaaj-cart-count">
              <span>{items.length}</span>
              <small>{items.length === 1 ? 'piece' : 'pieces'}</small>
            </div>
          </header>

          {items.length === 0 ? (
            <div className="xaaj-empty-state">
              <div className="xaaj-empty-mark">
                {wishlist ? <Heart size={25} strokeWidth={1.25} /> : <ShoppingBag size={25} strokeWidth={1.25} />}
              </div>
              <span className="eyebrow">
                {wishlist ? 'Nothing saved yet' : 'Your collection is waiting'}
              </span>
              <h2>
                {wishlist ? 'Keep something beautiful close.' : 'Start with something beautiful.'}
              </h2>
              <p>
                Explore Noorika and find pieces made to become part of everyday rituals.
              </p>
              <Button to="/shop">Explore the collection</Button>
            </div>
          ) : (
            <div className="xaaj-shopping-layout">
              <section className="xaaj-shopping-items">
                {!wishlist && (
                  <div className="xaaj-shipping-progress">
                    <div className="xaaj-shipping-copy">
                      <span>
                        {remainingForFreeShipping > 0
                          ? <>Add <strong>{money(remainingForFreeShipping)}</strong> more for complimentary shipping.</>
                          : <>Your order qualifies for <strong>complimentary shipping.</strong></>}
                      </span>
                      <span>{Math.round(freeShippingProgress)}%</span>
                    </div>
                    <div className="xaaj-progress-track">
                      <span style={{ width: `${freeShippingProgress}%` }} />
                    </div>
                  </div>
                )}

                <div className="xaaj-items-header">
                  <span>{wishlist ? 'Saved pieces' : 'Your pieces'}</span>
                  <span>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
                </div>

                <div className="xaaj-item-list">
                  {items.map(item => {
                    const product = getProduct(item)
                    const qty = item.qty || 1
                    const productUrl = getProductUrl(item)
                    const image = product.image || item.image
                    const name = product.name || item.name
                    const category = product.category || item.category
                    const price = Number(product.price ?? item.price ?? 0)

                    return (
                      <article className="xaaj-shopping-item" key={item.id || item._id}>
                        <Link
                          to={productUrl}
                          className="xaaj-shopping-image"
                          aria-label={`View ${name}`}
                        >
                          <img src={optimizeImageUrl(image, 300)} alt={name} loading="lazy" decoding="async" />
                          <span>View piece <ArrowRight size={13} /></span>
                        </Link>

                        <div className="xaaj-shopping-info">
                          <div className="xaaj-item-topline">
                            <span>{category || 'Noorika Collection'}</span>
                            <button
                              type="button"
                              className="xaaj-item-remove"
                              aria-label={`Remove ${name}`}
                              onClick={() => wishlist ? toggleWish(item.id || item._id) : remove(item.id || item._id)}
                            >
                              <X size={16} />
                            </button>
                          </div>

                          <Link to={productUrl} className="xaaj-shopping-title">
                            <h2>{name}</h2>
                          </Link>

                          <p className="xaaj-item-price">{money(price)}</p>

                          <div className="xaaj-item-actions">
                            {!wishlist ? (
                              <div className="xaaj-quantity-control" aria-label={`Quantity for ${name}`}>
                                <button type="button" onClick={() => change(item.id || item._id, -1)} aria-label="Decrease quantity">
                                  <Minus size={13} />
                                </button>
                                <span>{qty}</span>
                                <button type="button" onClick={() => change(item.id || item._id, 1)} aria-label="Increase quantity">
                                  <Plus size={13} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="xaaj-text-action"
                                onClick={() => {
                                 if (isAdminPreviewMode()) {
                                   window.alert(
                                     'Admin Preview Mode: adding products to cart is disabled.'
                                   )
                                   return
                                 }

                                 add(product)
                               }}
                              >
                                <ShoppingBag size={14} /> Add to cart
                              </button>
                            )}

                            <Link to={productUrl} className="xaaj-view-link">
                              View details <ArrowRight size={14} />
                            </Link>
                          </div>
                        </div>

                        <strong className="xaaj-item-total">
                          {money(price * qty)}
                        </strong>
                      </article>
                    )
                  })}
                </div>
              </section>

              {!wishlist && (
                <aside className="xaaj-order-summary">
                  <div className="xaaj-summary-kicker">Noorika / ORDER</div>
                  <h2>Order summary</h2>
                  <p className="xaaj-summary-intro">Thoughtfully packed and prepared for its journey to you.</p>

                  <div className="xaaj-summary-lines">
                    <div><span>Subtotal</span><strong>{money(total)}</strong></div>
                    <div>
                      <span>Shipping</span>
                      <strong>{shippingFee === 0 ? 'Complimentary' : money(shippingFee)}</strong>
                    </div>
                  </div>

                  <div className="xaaj-summary-total">
                    <span>Total</span>
                    <strong>{money(grandTotal)}</strong>
                  </div>

                  <Button to="/checkout" className="xaaj-checkout-button">
                    Continue to checkout
                  </Button>

                  <div className="xaaj-summary-note">
                    <ShieldCheck size={16} />
                    <span>Secure checkout · Carefully packed · Damage support within 48 hours</span>
                  </div>
                </aside>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  )
}


// ============================================================
// PREMIUM POLICY ACCORDION
// ============================================================

function PolicyAccordion({ sections }) {
  return (
    <div className="policy-accordion">
      {sections.map((section, index) => (
        <details className="policy-item" key={section.title} open={index === 0}>
          <summary>
            <span>{section.title}</span>
            <span className="policy-plus" aria-hidden="true">+</span>
          </summary>
          <div className="policy-answer">
            {section.content}
          </div>
        </details>
      ))}
    </div>
  )
}

const policyAccordionStyles = `
  .policy-page {
    background: #f7f3ed;
  }
  .policy-page .wrap.narrow {
    max-width: 900px;
  }
  .policy-hero {
    padding: 78px 0 46px;
  }
  .policy-hero .eyebrow {
    display: block;
    margin-bottom: 18px;
    letter-spacing: .24em;
  }
  .policy-hero h1 {
    max-width: 760px;
    margin: 0 0 20px;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(48px, 7vw, 82px);
    line-height: .98;
    font-weight: 400;
    letter-spacing: -.035em;
  }
  .policy-hero .policy-intro {
    max-width: 720px;
    margin: 0;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(20px, 2.2vw, 27px);
    line-height: 1.45;
    color: #393632;
  }
  .policy-effective {
    margin-top: 18px;
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: #77716a;
  }
  .policy-accordion {
    border-top: 1px solid rgba(45, 42, 38, .16);
    margin: 10px 0 80px;
  }
  .policy-item {
    border-bottom: 1px solid rgba(45, 42, 38, .16);
  }
  .policy-item summary {
    list-style: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 27px 0;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(22px, 2.2vw, 29px);
    line-height: 1.25;
    color: #292724;
    transition: opacity .25s ease;
  }
  .policy-item summary::-webkit-details-marker { display: none; }
  .policy-item summary:hover { opacity: .68; }
  .policy-plus {
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    font-family: Arial, sans-serif;
    font-size: 24px;
    font-weight: 300;
    line-height: 1;
    transition: transform .3s ease;
  }
  .policy-item[open] .policy-plus {
    transform: rotate(45deg);
  }
  .policy-answer {
    max-width: 790px;
    padding: 0 46px 30px 0;
    color: #68635d;
    font-family: Arial, sans-serif;
    font-size: 15px;
    line-height: 1.8;
    animation: policyReveal .35s ease both;
  }
  .policy-answer p { margin: 0 0 16px; }
  .policy-answer p:last-child { margin-bottom: 0; }
  .policy-answer ul { margin: 0 0 16px; padding-left: 22px; }
  .policy-answer li { margin: 0 0 8px; }
  .policy-answer strong { color: #36322e; }
  .policy-answer a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
  @keyframes policyReveal {
    from { opacity: 0; transform: translateY(-5px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @media (max-width: 700px) {
    .policy-hero { padding: 54px 0 34px; }
    .policy-hero h1 { font-size: 48px; }
    .policy-item summary { padding: 22px 0; font-size: 23px; }
    .policy-answer { padding: 0 0 25px; font-size: 14px; }
  }
`

// ============================================================
// SIMPLE PAGE
// ============================================================

function SimplePage({
  title,
  eyebrow,
  children,
  policy = false,
  intro = '',
  effectiveDate = '',
  showNewsletter = true
}) {

  if (policy) {
    return (
      <>
        <Header />
        <style>{policyAccordionStyles}</style>
        <main className="page simple policy-page">
          <div className="wrap narrow">
            <div className="policy-hero">
              <span className="eyebrow">{eyebrow}</span>
              <h1>{title}</h1>
              <p className="policy-intro">{intro}</p>
              {effectiveDate && (
                <p className="policy-effective">Effective date: {effectiveDate}</p>
              )}
            </div>
            {children}
          </div>
        </main>
        {showNewsletter && <Newsletter />}
        <Footer />
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="page simple">
        <div className="wrap narrow">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          {children}
        </div>
      </main>
      {showNewsletter && <Newsletter />}
      <Footer />
    </>
  )
}


// ============================================================
// BLOG — PREMIUM EDITORIAL DESIGN
// ============================================================

const fallbackBlogPosts = [
  {
    id: 'blog-1',
    title: 'How to Find Your Signature Scent',
    slug: 'how-to-find-your-signature-scent',
    coverImage: '/perfume-ritual.png',
    category: 'Fragrance Guide',
    excerpt: 'A simple guide to choosing a fragrance that feels personal, memorable and unmistakably you.',
    content: `A signature scent should feel like a natural extension of your personality. Start by noticing the fragrance families you are drawn to, from fresh citrus and airy florals to warm woods, amber and soft musk.

Try a fragrance on your skin rather than judging it only from the first spray. The opening notes are just the beginning; give the heart and base notes time to unfold.

Choose what makes you feel confident and comfortable. The best signature scent is not simply the one that gets noticed, but the one that feels right every time you wear it.`,
    author: 'Noorika Jewels Editorial',
    publishDate: '2026-10-12',
    isPublished: true
  },
  {
    id: 'blog-2',
    title: 'Understanding Top, Heart and Base Notes',
    slug: 'understanding-top-heart-and-base-notes',
    coverImage: '/perfume-ritual.png',
    category: 'The Notes',
    excerpt: 'Learn how a perfume evolves on your skin, from its first impression to its lingering finish.',
    content: `Perfume unfolds in stages. Top notes create the first impression and are often bright, sparkling or fresh. They gradually give way to heart notes, the character at the centre of the composition.

Base notes develop more slowly and help give a fragrance depth and lasting warmth. Woods, resins, amber and musk are common examples, though every composition has its own personality.

Let a fragrance settle before deciding how it suits you. Its full story is revealed over time, not in a single moment.`,
    author: 'Noorika Jewels Editorial',
    publishDate: '2026-10-08',
    isPublished: true
  },
  {
    id: 'blog-3',
    title: 'Make Your Fragrance Last Longer',
    slug: 'make-your-fragrance-last-longer',
    coverImage: '/perfume-ritual.png',
    category: 'Perfume Rituals',
    excerpt: 'Small everyday habits that help your favourite fragrance wear beautifully throughout the day.',
    content: `Fragrance tends to last better on moisturised skin. Apply an unscented moisturiser first, then spray your perfume onto pulse points such as the wrists or sides of the neck.

Avoid rubbing your wrists together, as this can change how the fragrance develops. A light, considered application is often more elegant than repeatedly overspraying.

Store perfume away from direct sunlight, heat and humidity to help protect its character. Keep the bottle in a cool, dry place and enjoy it as part of your daily ritual.`,
    author: 'Noorika Jewels Editorial',
    publishDate: '2026-10-03',
    isPublished: true
  }
]

function normalizeBlogPost(post, index = 0) {
  if (!post || typeof post !== 'object') return null

  return {
    ...post,
    id: post.id || post._id || `blog-${index}`,
    title: post.title || 'Fragrance Story',
    slug: post.slug || '',
    coverImage: post.coverImage || post.image || post.featuredImage || '',
    category: post.category || 'Fragrance Journal',
    excerpt: post.excerpt || post.shortExcerpt || '',
    content: post.content || post.article || '',
    author: post.author || 'Noorika Jewels Editorial',
    publishDate: post.publishDate || post.publishedAt || post.createdAt || '',
    isPublished: post.isPublished !== false && post.published !== false
  }
}

function formatBlogDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function BlogDesignStyles() {
  return (
    <style>{`
      .noorika-home .noorika-blog-home-section {
        display: block !important;
        position: relative !important;
        visibility: visible !important;
        opacity: 1 !important;
        width: 100% !important;
        min-height: 180px !important;
        height: auto !important;
        overflow: visible !important;
        clear: both !important;
        background: #faf9f6 !important;
        z-index: 1 !important;
      }

      .xaaj-blog-shell,
      .xaaj-blog-article-shell {
        --blog-ink: #292825;
        --blog-muted: #77736b;
        --blog-line: rgba(41,40,37,.14);
        --blog-soft: #f4f1eb;
        --blog-paper: #faf9f6;
        --blog-serif: Georgia, 'Times New Roman', serif;
      }

      .xaaj-blog-shell {
        position: relative;
        display: block;
        width: 100%;
        min-height: 180px;
        overflow: visible;
        background: #faf9f6;
        padding: 42px 0 64px;
        margin: 0;
        clear: both;
      }

      .xaaj-blog-home-content {
        display: block;
        width: min(100% - 40px, 1320px);
        margin: 0 auto;
        padding: 0;
      }

      .xaaj-blog-kicker {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 20px;
        font-size: 10px;
        letter-spacing: .2em;
        text-transform: uppercase;
        font-weight: 700;
      }

      .xaaj-blog-kicker::before {
        content: '';
        width: 34px;
        height: 1px;
        background: currentColor;
        opacity: .7;
      }

      .xaaj-blog-hero h1 {
        max-width: 780px;
        margin: 0;
        font-family: var(--blog-serif);
        font-size: clamp(48px, 7vw, 88px);
        font-weight: 400;
        line-height: .96;
        letter-spacing: -.045em;
      }

      .xaaj-blog-hero p {
        max-width: 570px;
        margin: 26px 0 0;
        font-size: 15px;
        line-height: 1.75;
        color: #74685b;
      }

      .xaaj-blog-feature-wrap {
        width: min(1180px, calc(100% - 44px));
        margin: -62px auto 0;
        position: relative;
        z-index: 3;
      }

      .xaaj-blog-feature {
        display: grid;
        grid-template-columns: minmax(0, 1.18fr) minmax(360px, .82fr);
        min-height: 440px;
        background: #fff;
        box-shadow: 0 24px 70px rgba(36,34,30,.13);
      }

      .xaaj-blog-feature-image {
        position: relative;
        min-height: 440px;
        overflow: hidden;
      }

      .xaaj-blog-feature-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 1s cubic-bezier(.22,1,.36,1);
      }

      .xaaj-blog-feature:hover .xaaj-blog-feature-image img { transform: scale(1.045); }

      .xaaj-blog-feature-copy {
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 54px clamp(30px, 5vw, 70px);
      }

      .xaaj-blog-category {
        display: inline-flex;
        width: fit-content;
        color: var(--blog-muted);
        font-size: 10px;
        line-height: 1;
        font-weight: 700;
        letter-spacing: .16em;
        text-transform: uppercase;
      }

      .xaaj-blog-feature-copy h2 {
        margin: 20px 0 18px;
        font-family: var(--blog-serif);
        color: var(--blog-ink);
        font-size: clamp(31px, 4vw, 49px);
        font-weight: 400;
        line-height: 1.04;
        letter-spacing: -.035em;
      }

      .xaaj-blog-feature-copy p {
        margin: 0;
        color: var(--blog-muted);
        font-size: 14px;
        line-height: 1.8;
      }

      .xaaj-blog-meta {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-top: 28px;
        color: #98938a;
        font-size: 11px;
      }

      .xaaj-blog-read {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 12px;
        width: fit-content;
        margin-top: 34px;
        color: var(--blog-ink);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: .13em;
        text-transform: uppercase;
        text-decoration: none;
      }

      .xaaj-blog-read svg { transition: transform .35s ease; }
      .xaaj-blog-read:hover svg { transform: translateX(6px); }
      .xaaj-blog-read::after {
        content: '';
        position: absolute;
        left: 0;
        right: 28px;
        bottom: -8px;
        height: 1px;
        background: var(--blog-ink);
        transform-origin: left;
        transition: transform .35s ease;
      }
      .xaaj-blog-read:hover::after { transform: scaleX(.55); }

      .xaaj-blog-content {
        width: min(1180px, calc(100% - 44px));
        margin: 108px auto 0;
      }

      .xaaj-blog-content-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 30px;
        margin-bottom: 34px;
      }

      .xaaj-blog-content-head h2 {
        margin: 8px 0 0;
        font-family: var(--blog-serif);
        font-size: clamp(30px, 4vw, 46px);
        font-weight: 400;
        line-height: 1;
        letter-spacing: -.035em;
        color: var(--blog-ink);
      }

      .xaaj-blog-content-head p {
        max-width: 410px;
        margin: 10px 0 0;
        color: var(--blog-muted);
        font-size: 13px;
        line-height: 1.7;
      }

      .xaaj-blog-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 42px;
        padding-bottom: 18px;
        border-bottom: 1px solid var(--blog-line);
      }

      .xaaj-blog-filter {
        border: 1px solid var(--blog-line);
        background: transparent;
        color: #6f6b64;
        padding: 10px 17px;
        border-radius: 999px;
        font: inherit;
        font-size: 10px;
        letter-spacing: .11em;
        text-transform: uppercase;
        cursor: pointer;
        transition: all .3s ease;
      }

      .xaaj-blog-filter:hover,
      .xaaj-blog-filter.active {
        background: var(--blog-ink);
        color: #fff;
        border-color: var(--blog-ink);
        transform: translateY(-1px);
      }

      .xaaj-blog-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 30px;
      }

      .xaaj-blog-card {
        min-width: 0;
        background: #fff;
        border: 1px solid rgba(44,42,38,.06);
        box-shadow: 0 8px 30px rgba(44,42,38,.07);
        overflow: hidden;
        transition: transform .45s cubic-bezier(.22,1,.36,1), box-shadow .45s ease;
      }

      .xaaj-blog-card:hover {
        transform: translateY(-7px);
        box-shadow: 0 18px 46px rgba(44,42,38,.13);
      }

      .xaaj-blog-card-image {
        position: relative;
        display: block;
        aspect-ratio: 1.58 / 1;
        overflow: hidden;
        background: #eeeae3;
      }

      .xaaj-blog-card-image img,
      .xaaj-blog-card-placeholder {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: cover;
        transition: transform .8s cubic-bezier(.22,1,.36,1);
      }

      .xaaj-blog-card:hover .xaaj-blog-card-image img { transform: scale(1.045); }

      .xaaj-blog-card-number {
        display: none;
      }

      .xaaj-blog-card-copy {
        padding: 24px 27px 27px;
      }

      .xaaj-blog-category {
        display: inline-block;
        color: #b96f60;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: .13em;
        line-height: 1.2;
        text-transform: uppercase;
      }

      .xaaj-blog-card-copy h3 {
        margin: 12px 0 12px;
        font-family: var(--blog-serif);
        color: var(--blog-ink);
        font-size: 26px;
        font-weight: 400;
        line-height: 1.12;
        letter-spacing: -.025em;
      }

      .xaaj-blog-card-copy h3 a {
        color: inherit;
        text-decoration: none;
      }

      .xaaj-blog-card-copy p {
        margin: 0;
        color: #77736d;
        font-size: 14px;
        line-height: 1.55;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .xaaj-blog-card-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        margin-top: 18px;
        padding-top: 0;
        border-top: 0;
        color: #8b867e;
        font-size: 12px;
      }

      .xaaj-blog-card-footer .xaaj-blog-read {
        margin-top: 0;
        color: #b96f60;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0;
        text-transform: none;
      }

      .xaaj-blog-skeleton {
        aspect-ratio: 1.12 / 1;
        background: linear-gradient(100deg,#eeeae3 20%,#f7f5f1 40%,#eeeae3 60%);
        background-size: 200% 100%;
        animation: xaajBlogShimmer 1.5s linear infinite;
      }

      @keyframes xaajBlogShimmer { to { background-position: -200% 0; } }

      .xaaj-blog-empty {
        padding: 80px 20px;
        border-top: 1px solid var(--blog-line);
        text-align: center;
      }

      .xaaj-blog-empty h2 {
        margin: 0 0 10px;
        font-family: var(--blog-serif);
        font-weight: 400;
        font-size: 34px;
      }
      .xaaj-blog-empty p { color: var(--blog-muted); font-size: 13px; }

      .xaaj-blog-article-shell {
        background: var(--blog-paper);
        padding: 45px 0 110px;
      }

      .xaaj-blog-article {
        width: min(1040px, calc(100% - 44px));
        margin: 0 auto;
      }

      .xaaj-blog-breadcrumbs {
        display: flex;
        gap: 9px;
        flex-wrap: wrap;
        margin-bottom: 62px;
        color: #9b968e;
        font-size: 10px;
      }
      .xaaj-blog-breadcrumbs a { color: inherit; text-decoration: none; }
      .xaaj-blog-breadcrumbs a:hover { color: var(--blog-ink); }

      .xaaj-blog-article-header {
        max-width: 860px;
        margin: 0 auto 45px;
        text-align: center;
      }

      .xaaj-blog-article-header h1 {
        margin: 17px 0 20px;
        font-family: var(--blog-serif);
        font-size: clamp(42px, 6vw, 76px);
        font-weight: 400;
        line-height: 1;
        letter-spacing: -.045em;
        color: var(--blog-ink);
      }

      .xaaj-blog-article-meta {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 10px;
        color: #918c84;
        font-size: 11px;
      }

      .xaaj-blog-article-cover {
        width: 100%;
        aspect-ratio: 1.8 / 1;
        overflow: hidden;
        background: var(--blog-soft);
      }

      .xaaj-blog-article-cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .xaaj-blog-article-body {
        max-width: 720px;
        margin: 58px auto 0;
      }

      .xaaj-blog-article-excerpt {
        margin: 0 0 42px;
        font-family: var(--blog-serif);
        font-size: 23px;
        line-height: 1.55;
        color: var(--blog-ink);
      }

      .xaaj-blog-article-content p {
        margin: 0 0 25px;
        color: #5f5b54;
        font-size: 15px;
        line-height: 2;
      }

      .xaaj-blog-article-content h2 {
        margin: 48px 0 18px;
        font-family: var(--blog-serif);
        color: var(--blog-ink);
        font-size: 30px;
        font-weight: 400;
      }

      .xaaj-blog-article-back {
        max-width: 720px;
        margin: 58px auto 0;
        padding-top: 24px;
        border-top: 1px solid var(--blog-line);
      }

      .xaaj-blog-article-back a {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: var(--blog-ink);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .12em;
        text-transform: uppercase;
        text-decoration: none;
      }

      .xaaj-blog-fade {
        animation: xaajBlogFade .8s cubic-bezier(.22,1,.36,1) both;
      }
      .xaaj-blog-fade-delay { animation-delay: .1s; }

      @keyframes xaajBlogFade {
        from { opacity: 0; transform: translateY(22px); }
        to { opacity: 1; transform: translateY(0); }
      }

      @media (max-width: 900px) {
        .xaaj-blog-feature { grid-template-columns: 1fr; }
        .xaaj-blog-feature-image { min-height: 390px; }
        .xaaj-blog-grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 24px; }
      }

      @media (max-width: 620px) {
        .xaaj-blog-shell { padding-bottom: 72px; }
        .xaaj-blog-feature-wrap,
        .xaaj-blog-content,
        .xaaj-blog-article { width: min(100% - 30px,1180px); }
        .xaaj-blog-feature-wrap { margin-top: -36px; }
        .xaaj-blog-feature-image { min-height: 300px; }
        .xaaj-blog-feature-copy { padding: 35px 26px 38px; }
        .xaaj-blog-content { margin-top: 72px; }
        .xaaj-blog-content-head { display: block; }
        .xaaj-blog-filters { margin-bottom: 30px; }
        .xaaj-blog-grid { grid-template-columns: 1fr; gap: 42px; }
        .xaaj-blog-card-image { aspect-ratio: 1.5 / 1; }
        .xaaj-blog-card-copy { padding: 21px 20px 23px; }
        .xaaj-blog-card-copy h3 { font-size: 23px; }
        .xaaj-blog-article-shell { padding-top: 28px; }
        .xaaj-blog-breadcrumbs { margin-bottom: 44px; }
        .xaaj-blog-article-header { margin-bottom: 34px; }
        .xaaj-blog-article-cover { aspect-ratio: 1.08 / 1; }
        .xaaj-blog-article-body { margin-top: 38px; }
        .xaaj-blog-article-excerpt { font-size: 20px; }
      }

      @media (prefers-reduced-motion: reduce) {
        .xaaj-blog-feature-image img,
        .xaaj-blog-card-image img,
        .xaaj-blog-read svg,
        .xaaj-blog-filter { transition: none; }
        .xaaj-blog-fade { animation: none; }
      }
    `}</style>
  )
}

function BlogCard({ post, index = 0 }) {
  return (
    <article className="xaaj-blog-card xaaj-blog-fade" style={{ animationDelay: `${Math.min(index * 70, 350)}ms` }}>
      <Link to={`/blog/${post.slug}`} className="xaaj-blog-card-image" aria-label={`Read ${post.title}`}>
        {post.coverImage ? (
          <NoorikaImage className="wood-blog-cover-shell" src={post.coverImage} alt={post.title} loading="lazy" />
        ) : (
          <div className="xaaj-blog-card-placeholder" />
        )}
        <span className="xaaj-blog-card-number">{String(index + 1).padStart(2, '0')}</span>
      </Link>

      <div className="xaaj-blog-card-copy">
        <span className="xaaj-blog-category">{post.category}</span>
        <h3><Link to={`/blog/${post.slug}`}>{post.title}</Link></h3>
        {post.excerpt && <p>{post.excerpt}</p>}

        <div className="xaaj-blog-card-footer">
          <span>{formatBlogDate(post.publishDate)}</span>
          <Link to={`/blog/${post.slug}`} className="xaaj-blog-read">
            Read article <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  )
}

function useBlogPosts() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadBlogs() {
      try {
        const result = await apiRequest('/blogs')

        // Public backend response: { success: true, data: [...] }
        // Also accept the alternate wrapped response shapes used by older builds.
        const rawPosts = Array.isArray(result?.data)
          ? result.data
          : Array.isArray(result?.data?.blogs)
            ? result.data.blogs
            : Array.isArray(result?.blogs)
              ? result.blogs
              : Array.isArray(result?.data?.items)
                ? result.data.items
                : []

        const livePosts = rawPosts
          .map((post, index) => normalizeBlogPost(post, index))
          .filter(post => post && post.isPublished && post.slug)

        if (!cancelled) setPosts(livePosts)
      } catch (error) {
        if (!cancelled) {
          console.error('Noorika blog load error:', error)
          setPosts([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadBlogs()
    return () => { cancelled = true }
  }, [])

  return { posts, loading }
}

function BlogSection() {
  const { posts, loading } = useBlogPosts()
  const visiblePosts = posts.filter(post => post?.isPublished !== false).slice(0, 3)

  return (
    <section
      className="xaaj-blog-shell noorika-blog-home-section"
      aria-label="Noorika Jewels journal"
      style={{
        display: 'block',
        position: 'relative',
        visibility: 'visible',
        opacity: 1,
        width: '100%',
        minHeight: '180px',
        clear: 'both',
        zIndex: 1
      }}
    >
      <BlogDesignStyles />

      <div className="xaaj-blog-content xaaj-blog-home-content">
        <div className="xaaj-blog-content-head">
          <div>
            <span className="xaaj-blog-kicker" style={{ color: '#77736b' }}>The Noorika Journal</span>
            <h2>Stories of Timeless Elegance</h2>
            <p>Discover jewellery guides, styling inspiration, bridal trends and the stories behind every treasured piece.</p>
          </div>
          <Link to="/blog" className="xaaj-blog-read">View all stories <ArrowRight size={14} /></Link>
        </div>

        {loading ? (
          <div className="xaaj-blog-grid">
            {[1, 2, 3].map(item => <div className="xaaj-blog-skeleton" key={item} />)}
          </div>
        ) : visiblePosts.length ? (
          <div className="xaaj-blog-grid">
            {visiblePosts.map((post, index) => (
              <BlogCard key={post.id || post.slug || index} post={post} index={index} />
            ))}
          </div>
        ) : (
          <div className="xaaj-blog-empty">
            <h2>No stories yet.</h2>
            <p>New jewellery stories will appear here soon.</p>
          </div>
        )}
      </div>
    </section>
  )
}

function BlogPage() {
  const { posts, loading } = useBlogPosts()
  const [category, setCategory] = useState('All')

  const categoryList = [
    'All',
    ...Array.from(new Set(posts.map(post => post.category).filter(Boolean)))
  ]

  const filteredPosts = category === 'All'
    ? posts
    : posts.filter(post => post.category === category)

  const heroPost = filteredPosts[0] || posts[0]

  return (
    <>
      <Header />
      <BlogDesignStyles />

      <main className="xaaj-blog-shell">
        <div className="xaaj-blog-content">
          <div className="xaaj-blog-filters" aria-label="Blog categories">
            {categoryList.map(item => (
              <button
                type="button"
                key={item}
                className={`xaaj-blog-filter ${category === item ? 'active' : ''}`}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="xaaj-blog-grid">
              {[1, 2, 3].map(item => <div className="xaaj-blog-skeleton" key={item} />)}
            </div>
          ) : filteredPosts.length ? (
            <div className="xaaj-blog-grid xaaj-blog-page-grid">
              {filteredPosts.map((post, index) => (
                <BlogCard key={post.id || post.slug || index} post={post} index={index} />
              ))}
            </div>
          ) : (
            <div className="xaaj-blog-empty">
              <h2>No stories yet.</h2>
              <p>New fragrance stories will appear here soon.</p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  )
}

function BlogArticle({ slug }) {
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadBlog() {
      try {
        const result = await apiRequest(`/blogs/${encodeURIComponent(slug)}`)
        const rawPost = result?.data?.blog || result?.blog || result?.data || result
        const livePost = normalizeBlogPost(rawPost)

        if (!cancelled && livePost?.title) {
          setPost(livePost)
          return
        }

        const fallback = fallbackBlogPosts.find(item => item.slug === slug)
        if (!cancelled) setPost(fallback || null)
      } catch (error) {
        if (!cancelled) {
          console.error('Blog article load error:', error)
          const fallback = fallbackBlogPosts.find(item => item.slug === slug)
          setPost(fallback || null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadBlog()
    return () => { cancelled = true }
  }, [slug])

  if (loading) {
    return (
      <>
        <Header />
        <BlogDesignStyles />
        <main className="xaaj-blog-article-shell">
          <div className="xaaj-blog-article"><span className="xaaj-blog-category">Blog</span><h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 400 }}>Loading story...</h1></div>
        </main>
        <Footer />
      </>
    )
  }

  if (!post) {
    return (
      <>
        <Header />
        <BlogDesignStyles />
        <main className="xaaj-blog-article-shell">
          <div className="xaaj-blog-article">
            <span className="xaaj-blog-category">Blog</span>
            <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 400 }}>Story not found.</h1>
            <p style={{ color: '#77736b', marginTop: 14 }}>This story may have been unpublished or the link may be incorrect.</p>
            <Button to="/blog">Back to blog</Button>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const contentParts = String(post.content || '').split(/\n{2,}/).map(part => part.trim()).filter(Boolean)

  return (
    <>
      <Header />
      <BlogDesignStyles />

      <main className="xaaj-blog-article-shell">
        <article className="xaaj-blog-article">
          <div className="xaaj-blog-breadcrumbs">
            <Link to="/">Home</Link><span>/</span><Link to="/blog">Blog</Link><span>/</span><span>{post.title}</span>
          </div>

          <header className="xaaj-blog-article-header xaaj-blog-fade">
            <span className="xaaj-blog-category">{post.category}</span>
            <h1>{post.title}</h1>
            <div className="xaaj-blog-article-meta">
              <span>By {post.author}</span><span>•</span><span>{formatBlogDate(post.publishDate)}</span>
            </div>
          </header>

          {post.coverImage && (
            <div className="xaaj-blog-article-cover xaaj-blog-fade xaaj-blog-fade-delay">
              <NoorikaImage className="wood-blog-cover-shell" src={post.coverImage} alt={post.title} />
            </div>
          )}

          <div className="xaaj-blog-article-body">
            {post.excerpt && <p className="xaaj-blog-article-excerpt">{post.excerpt}</p>}
            <div className="xaaj-blog-article-content">
              {contentParts.map((paragraph, index) => (
                <div key={index}>
                  {paragraph.split('\n').map((line, lineIndex) => {
                    const trimmed = line.trim()
                    if (!trimmed) return null
                    if (/^#{1,3}\s/.test(trimmed)) {
                      return <h2 key={lineIndex}>{trimmed.replace(/^#{1,3}\s/, '')}</h2>
                    }
                    return <p key={lineIndex}>{trimmed}</p>
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="xaaj-blog-article-back">
            <Link to="/blog"><ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} /> Back to all stories</Link>
          </div>
        </article>
      </main>

      <Footer />
    </>
  )
}

// ============================================================
// MAIN APP ROUTING
// ============================================================

function App() {

  // Authentication context
  const {
    login,
    register,
    verifyEmail,
    resendVerification,
    forgotPassword,
    verifyResetOtp,
    resetPassword,
    logout,
    user
  } = useAuth()

  const { cart, total, clearCart, loadProducts } = useStore()
  const location = useLocation()
  const path = location.pathname
  const navigate = useNavigate()

  // Load font resources without CSS @import blocking stylesheet parsing.
  useEffect(() => {
    const resources = [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'preconnect', href: 'https://res.cloudinary.com', crossOrigin: 'anonymous' },
      { rel: 'preconnect', href: 'https://images.unsplash.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap'
      }
    ]

    resources.forEach(resource => {
      const selector = `link[rel="${resource.rel}"][href="${resource.href}"]`
      if (document.head.querySelector(selector)) return
      const link = document.createElement('link')
      link.rel = resource.rel
      link.href = resource.href
      if (resource.crossOrigin) link.crossOrigin = resource.crossOrigin
      document.head.appendChild(link)
    })
  }, [])

  // Reset scroll position on client-side route changes (e.g. opening Blog from the footer).
  // If a hash target is present, scroll to that target instead of the page top.
  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: 'start' })
      })
      return
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname, location.key])

  const previewQueryActive =
    new URLSearchParams(location.search).get('xaajPreview') === '1'

  const isAdminPreview =
    previewQueryActive || adminPreviewSessionActive

  useEffect(() => {
    if (previewQueryActive) {
      // Preview state is kept only in this loaded app instance.
      // It does not persist to normal users or other browser tabs.
      adminPreviewSessionActive = true
    }
  }, [previewQueryActive])

  // ==========================================================
  // LOGIN STATE
  // ==========================================================

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ==========================================================
  // REGISTRATION STATE
  // ==========================================================

  const [registerName, setRegisterName] = useState('')
  const [registerEmail, setRegisterEmail] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [registerCountryCode, setRegisterCountryCode] = useState('+91')
  const [registerPhone, setRegisterPhone] = useState('')
  const [registerAddress, setRegisterAddress] = useState('')
  const [registerCity, setRegisterCity] = useState('')
  const [registerState, setRegisterState] = useState('')
  const [registerPin, setRegisterPin] = useState('')
  const [registerLoading, setRegisterLoading] = useState(false)
  const [registerError, setRegisterError] = useState('')

  // ==========================================================
  // EMAIL OTP STATE
  // ==========================================================

  const [otpEmail, setOtpEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpResending, setOtpResending] = useState(false)
  const [otpMessage, setOtpMessage] = useState('')
  const [otpError, setOtpError] = useState('')

  // ==========================================================
  // FORGOT PASSWORD / RESET PASSWORD STATE
  // ==========================================================

  const [resetEmail, setResetEmail] = useState('')
  const [resetOtp, setResetOtp] = useState('')
  const [resetToken, setResetToken] = useState(() =>
    window.sessionStorage.getItem('xaaj-reset-token') || ''
  )
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [resetConfirmPassword, setResetConfirmPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetError, setResetError] = useState('')
  const [resetMessage, setResetMessage] = useState('')

  // ==========================================================
  // CHECKOUT STATE
  // ==========================================================

  const [checkoutEmail, setCheckoutEmail] = useState('')
  const [checkoutName, setCheckoutName] = useState('')
  const [checkoutPhone, setCheckoutPhone] = useState('')
  const [checkoutAddress, setCheckoutAddress] = useState('')
  const [checkoutCity, setCheckoutCity] = useState('')
  const [checkoutState, setCheckoutState] = useState('')
  const [checkoutPin, setCheckoutPin] = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  // ==========================================================
  // PAYMENT METHOD
  // ==========================================================
  // razorpay = Online Payment
  // cod = Cash on Delivery
  // ==========================================================

  const [paymentMethod, setPaymentMethod] = useState('razorpay')

  // ==========================================================
  // MY ORDERS STATE
  // ==========================================================

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [cancellingOrderId, setCancellingOrderId] = useState('')

  // ==========================================================
  // PRODUCT REVIEW / FEEDBACK STATE
  // ==========================================================

  const [reviewingItem, setReviewingItem] = useState(null)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')

  const openReviewForm = (order, item) => {
    setReviewingItem({
      orderId: order?._id || order?.id,
      productId: item?.product,
      productName: item?.name || 'Product',
      image: item?.image || ''
    })
    setReviewRating(0)
    setReviewComment('')
    setReviewError('')
    setReviewMessage('')
  }

  const closeReviewForm = () => {
    if (reviewLoading) return
    setReviewingItem(null)
    setReviewRating(0)
    setReviewComment('')
    setReviewError('')
    setReviewMessage('')
  }

  const handleSubmitReview = async event => {
    event.preventDefault()

    if (!reviewingItem?.orderId || !reviewingItem?.productId) return

    if (!reviewRating) {
      setReviewError('Please select a rating from 1 to 5 stars.')
      return
    }

    try {
      setReviewLoading(true)
      setReviewError('')
      setReviewMessage('')

      const result = await reviewService.create({
        orderId: reviewingItem.orderId,
        productId: reviewingItem.productId,
        rating: reviewRating,
        comment: reviewComment
      })

      setOrders(currentOrders =>
        currentOrders.map(order => {
          const orderId = order?._id || order?.id
          if (String(orderId) !== String(reviewingItem.orderId)) return order

          return {
            ...order,
            items: Array.isArray(order.items)
              ? order.items.map(item =>
                  String(item.product) === String(reviewingItem.productId)
                    ? {
                        ...item,
                        reviewSubmitted: true,
                        reviewId: result?.review?._id || result?.data?.review?._id || null,
                        reviewedAt: new Date().toISOString()
                      }
                    : item
                )
              : order.items
          }
        })
      )

      // Refresh products so the latest rating/review count appears immediately
      // on Product Cards and Best-selling/New Arrivals sections.
      await loadProducts()

      setReviewMessage(result?.message || 'Thank you. Your review has been submitted.')

      window.setTimeout(() => {
        setReviewingItem(null)
        setReviewRating(0)
        setReviewComment('')
        setReviewMessage('')
      }, 900)
    } catch (error) {
      console.error('Review submission error:', error)
      setReviewError(
        error?.data?.message ||
        error?.message ||
        'Unable to submit your review. Please try again.'
      )
    } finally {
      setReviewLoading(false)
    }
  }

  // ==========================================================
  // CANCEL ORDER
  // ==========================================================

  const handleCancelOrder = async order => {
    const orderId = order?._id || order?.id

    if (!orderId) return

    if (order.status !== 'pending') {
      window.alert(
        'This order can no longer be cancelled online.\n\nPlease contact Customer Care at hello@noorikajewels.com or +91 9899446117.'
      )
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel Order #${String(orderId).slice(-8).toUpperCase()}?`
    )

    if (!confirmed) return

    try {
      setCancellingOrderId(orderId)
      setOrdersError('')

      const result = await apiRequest(`/orders/${orderId}/cancel`, {
        method: 'PATCH'
      })

      const updatedOrder = result?.data || result?.order

      setOrders(currentOrders =>
        currentOrders.map(item =>
          String(item._id || item.id) === String(orderId)
            ? updatedOrder || { ...item, status: 'cancelled' }
            : item
        )
      )

      window.alert('Order cancelled successfully.')
    } catch (error) {
      console.error('Order cancellation error:', error)

      window.alert(
        error?.message ||
        'Unable to cancel this order. Please contact Customer Care at hello@noorikajewels.com or +91 9899446117.'
      )
    } finally {
      setCancellingOrderId('')
    }
  }

  useEffect(() => {
    if (!user) {
      setOrders([])
      return
    }

    let cancelled = false

    async function loadOrders() {
      try {
        setOrdersLoading(true)
        setOrdersError('')

        const result = await orderService.list()
        const orderList = result?.data || result?.orders || []

        if (!cancelled) {
          setOrders(Array.isArray(orderList) ? orderList : [])
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Orders load error:', error)
          setOrdersError(
            error?.message ||
            'Unable to load your orders.'
          )
        }
      } finally {
        if (!cancelled) {
          setOrdersLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      cancelled = true
    }
  }, [user])

  // ==========================================================
  // PREFILL CHECKOUT FROM SAVED USER ADDRESS
  // ==========================================================

  useEffect(() => {
    if (!user) return

    const savedAddress = user.addresses?.[0]

    if (user.email) setCheckoutEmail(user.email)
    if (user.name && !checkoutName) setCheckoutName(user.name)

    if (savedAddress) {
      if (savedAddress.name && !checkoutName) {
        setCheckoutName(savedAddress.name)
      }
      if (savedAddress.phone && !checkoutPhone) {
        setCheckoutPhone(normalizeIndiaPhone(savedAddress.phone))
      }
      if (savedAddress.line1 && !checkoutAddress) {
        setCheckoutAddress(savedAddress.line1)
      }
      if (savedAddress.city && !checkoutCity) {
        setCheckoutCity(savedAddress.city)
      }
      if (savedAddress.state && !checkoutState) {
        setCheckoutState(savedAddress.state)
      }
      if (savedAddress.postalCode && !checkoutPin) {
        setCheckoutPin(savedAddress.postalCode)
      }
    }
  }, [user])

  // ==========================================================
  // RAZORPAY
  // ==========================================================

  const loadRazorpay = () => new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve()

    const existing = document.querySelector('script[data-razorpay-checkout]')

    if (existing) {
      existing.addEventListener('load', resolve, { once: true })
      existing.addEventListener('error', reject, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = resolve
    script.onerror = () => reject(new Error('Unable to load Razorpay.'))
    document.body.appendChild(script)
  })

  // ==========================================================
  // CHECKOUT PAYMENT
  // ==========================================================

  const handleCheckoutPayment = async e => {
    e.preventDefault()

    if (isAdminPreview) {
      setPaymentError(
        'Admin Preview Mode: checkout and ordering are disabled.'
      )
      return
    }

    setPaymentError('')

    // --------------------------------------------------------
    // Login required
    // --------------------------------------------------------

    if (!user) {
      navigate('/account')
      return
    }

    // --------------------------------------------------------
    // Cart validation
    // --------------------------------------------------------

    if (!cart.length) {
      setPaymentError('Your cart is empty.')
      return
    }

    // --------------------------------------------------------
    // Checkout validation
    // --------------------------------------------------------

    if (
      !checkoutEmail.trim() ||
      !checkoutName.trim() ||
      !checkoutPhone.trim() ||
      !checkoutAddress.trim() ||
      !checkoutCity.trim() ||
      !checkoutState.trim() ||
      !checkoutPin.trim()
    ) {
      setPaymentError('Please fill in all checkout details.')
      return
    }

    // --------------------------------------------------------
    // Phone validation: +91 is displayed separately from the 10-digit number.
    const normalizedCheckoutPhone = normalizeIndiaPhone(checkoutPhone)

    if (!/^[6-9]\d{9}$/.test(normalizedCheckoutPhone)) {
      setPaymentError(
        'Please enter a valid 10-digit Indian mobile number.'
      )
      return
    }

    // --------------------------------------------------------

    // PIN validation
    // --------------------------------------------------------

    if (!/^\d{6}$/.test(checkoutPin.trim())) {
      setPaymentError(
        'Please enter a valid 6-digit PIN code.'
      )
      return
    }

    try {
      setPaymentLoading(true)

      // ======================================================
      // COMMON ORDER DATA
      // ======================================================

      const orderData = {
        items: cart.map(item => ({
          product: item.id,
          quantity: item.qty || 1
        })),

        paymentMethod,

        shippingAddress: {
          name: checkoutName.trim(),
          email: checkoutEmail.trim().toLowerCase(),
          phone: normalizedCheckoutPhone,
          address: checkoutAddress.trim(),
          city: checkoutCity.trim(),
          state: checkoutState.trim(),
          pin: checkoutPin.trim()
        }
      }

      // ======================================================
      // CASH ON DELIVERY
      // ======================================================

      if (paymentMethod === 'cod') {
        const orderResult = await apiRequest(
          '/orders',
          {
            method: 'POST',
            body: JSON.stringify(orderData)
          }
        )

        if (!orderResult?.success) {
          throw new Error(
            orderResult?.message ||
            'Unable to place COD order.'
          )
        }

        // Save latest order for confirmation page.
        window.sessionStorage.setItem(
          'xaaj-payment-success',
          'true'
        )

        window.sessionStorage.setItem(
          'xaaj-last-order',
          JSON.stringify(orderResult.data)
        )

        // Clear cart only after the COD order is successfully created.
        clearCart()

        navigate('/order-confirmation')
        return
      }

      // ======================================================
      // ONLINE PAYMENT - RAZORPAY
      // ======================================================

      await loadRazorpay()

      const orderResult = await apiRequest(
        '/payment/create-order',
        {
          method: 'POST',
          body: JSON.stringify({
            ...orderData,
            paymentMethod: 'razorpay'
          })
        }
      )

      const razorpayOrder = orderResult?.data

      if (
        !razorpayOrder?.id ||
        !razorpayOrder?.keyId
      ) {
        throw new Error(
          orderResult?.message ||
          'Unable to create Razorpay order.'
        )
      }

      // ======================================================
      // RAZORPAY OPTIONS
      // ======================================================

      const options = {
        key: razorpayOrder.keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'Noorika',
        description: 'Noorika Store Order',
        order_id: razorpayOrder.id,

        prefill: {
          name: checkoutName.trim(),
          email: checkoutEmail.trim().toLowerCase(),
          contact: normalizedCheckoutPhone
        },

        notes: {
          address: checkoutAddress.trim(),
          city: checkoutCity.trim(),
          state: checkoutState.trim(),
          pin: checkoutPin.trim()
        },

        theme: {
          color: '#2b2a27'
        },

        // ====================================================
        // PAYMENT SUCCESS
        // ====================================================

        handler: async response => {
          try {
            const verifyResult = await apiRequest(
              '/payment/verify',
              {
                method: 'POST',
                body: JSON.stringify(response)
              }
            )

            if (!verifyResult?.success) {
              throw new Error(
                verifyResult?.message ||
                'Payment verification failed.'
              )
            }

            window.sessionStorage.setItem(
              'xaaj-payment-success',
              'true'
            )

            window.sessionStorage.setItem(
              'xaaj-last-order',
              JSON.stringify(verifyResult.data)
            )

            // Clear cart only after Razorpay payment is verified successfully.
            clearCart()

            navigate('/order-confirmation')
          } catch (verifyError) {
            console.error(
              'Payment verification error:',
              verifyError
            )

            setPaymentError(
              verifyError?.message ||
              'Payment verification failed. Please contact support.'
            )
          } finally {
            setPaymentLoading(false)
          }
        },

        // ====================================================
        // RAZORPAY MODAL CLOSED
        // ====================================================

        modal: {
          ondismiss: () => {
            setPaymentLoading(false)
          }
        }
      }

      // ======================================================
      // OPEN RAZORPAY
      // ======================================================

      const razorpay = new window.Razorpay(options)

      // ======================================================
      // PAYMENT FAILED
      // ======================================================

      razorpay.on(
        'payment.failed',
        response => {
          console.error(
            'Razorpay payment failed:',
            response?.error
          )

          setPaymentError(
            response?.error?.description ||
            'Payment failed. Please try again.'
          )

          setPaymentLoading(false)
        }
      )

      razorpay.open()
    } catch (paymentErr) {
      console.error(
        'Checkout error:',
        paymentErr
      )

      setPaymentError(
        paymentErr?.message ||
        'Unable to process your order. Please try again.'
      )

      setPaymentLoading(false)
    }
  }

  // ==========================================================
  // LOGIN
  // ==========================================================

  const handleLogin = async e => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)

      const result = await login(email.trim(), password)

      if (!result?.success) {
        if (result?.requiresEmailVerification) {
          setOtpEmail(result.email || email.trim())
          setOtp('')
          setOtpError('')
          setOtpMessage('Please verify your email before signing in.')
          navigate(
            `/verify-email?email=${encodeURIComponent(
              result.email || email.trim()
            )}`
          )
          return
        }

        setError(
          result?.message ||
          'Invalid email or password.'
        )
        return
      }

      if (result?.requiresEmailVerification) {
        const verificationEmail =
          result.email || email.trim()

        setOtpEmail(verificationEmail)
        setOtp('')
        setOtpError('')
        setOtpMessage('Please verify your email first.')

        navigate(
          `/verify-email?email=${encodeURIComponent(
            verificationEmail
          )}`
        )

        return
      }

      const loggedInUser = result?.user || null

      if (loggedInUser?.role === 'admin') {
        // Replace /account in browser history so
        // Back does not return to the customer account page.
        navigate('/admin', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      console.error('Login error:', err)

      setError(
        err?.message ||
        'Unable to login. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // ==========================================================
  // REGISTER
  // ==========================================================

  const handleRegister = async e => {
    e.preventDefault()
    setRegisterError('')

    if (
      !registerName.trim() ||
      !registerEmail.trim() ||
      !registerPassword ||
      !registerPhone.trim() ||
      !registerAddress.trim() ||
      !registerCity.trim() ||
      !registerState.trim() ||
      !registerPin.trim()
    ) {
      setRegisterError('Please fill in all registration details.')
      return
    }

    if (registerPassword.length < 8) {
      setRegisterError(
        'Password must be at least 8 characters.'
      )
      return
    }

    if (registerPhone.replace(/\D/g, '').length < 7 || registerPhone.replace(/\D/g, '').length > 15) {
      setRegisterError('Please enter a valid phone number, including area code.')
      return
    }

    if (!/^\d{6}$/.test(registerPin)) {
      setRegisterError('PIN code must be 6 digits.')
      return
    }

    try {
      setRegisterLoading(true)

      const result = await register({
        name: registerName.trim(),
        email: registerEmail.trim(),
        password: registerPassword,
        phone: `${registerCountryCode === '+1-CA' ? '+1' : registerCountryCode}${registerPhone.trim()}`,
        address: registerAddress.trim(),
        city: registerCity.trim(),
        state: registerState.trim(),
        pin: registerPin.trim()
      })

      if (!result?.success) {
        setRegisterError(
          result?.message ||
          'Unable to create your account.'
        )
        return
      }

      const verificationEmail =
        result.email || registerEmail.trim()

      setOtpEmail(verificationEmail)
      setOtp('')
      setOtpError('')
      setOtpMessage(
        'We sent a 6-digit verification code to your email. It is valid for 10 minutes.'
      )

      navigate(
        `/verify-email?email=${encodeURIComponent(
          verificationEmail
        )}`
      )
    } catch (err) {
      console.error('Registration error:', err)

      setRegisterError(
        err?.message ||
        'Unable to create your account. Please try again.'
      )
    } finally {
      setRegisterLoading(false)
    }
  }

  // ==========================================================
  // VERIFY EMAIL OTP
  // ==========================================================

  const handleVerifyEmail = async e => {
    e.preventDefault()
    setOtpError('')
    setOtpMessage('')

    const verificationEmail =
      otpEmail.trim() ||
      new URLSearchParams(location.search).get('email') ||
      ''

    if (!verificationEmail) {
      setOtpError('Email address is required.')
      return
    }

    if (!/^\d{6}$/.test(otp)) {
      setOtpError('Please enter the 6-digit OTP.')
      return
    }

    try {
      setOtpLoading(true)

      const result = await verifyEmail(
        verificationEmail,
        otp
      )

      if (!result?.success) {
        setOtpError(
          result?.message ||
          'Invalid or expired OTP.'
        )
        return
      }

      // Backend returns a token and user after verification.
      // AuthContext saves both and logs the user in.
      navigate('/')
    } catch (err) {
      console.error(
        'Email verification error:',
        err
      )

      setOtpError(
        err?.message ||
        'Unable to verify email. Please try again.'
      )
    } finally {
      setOtpLoading(false)
    }
  }

  // ==========================================================
  // RESEND OTP
  // ==========================================================

  const handleResendOtp = async () => {
    setOtpError('')
    setOtpMessage('')

    const verificationEmail =
      otpEmail.trim() ||
      new URLSearchParams(location.search).get('email') ||
      ''

    if (!verificationEmail) {
      setOtpError('Email address is required.')
      return
    }

    try {
      setOtpResending(true)

      const result = await resendVerification(
        verificationEmail
      )

      if (!result?.success) {
        setOtpError(
          result?.message ||
          'Unable to resend OTP.'
        )
        return
      }

      setOtpMessage(
        'A new OTP has been sent to your email. It is valid for 10 minutes.'
      )
    } catch (err) {
      console.error('Resend OTP error:', err)

      setOtpError(
        err?.message ||
        'Unable to resend OTP. Please try again.'
      )
    } finally {
      setOtpResending(false)
    }
  }

  // ==========================================================
  // FORGOT PASSWORD - SEND OTP
  // ==========================================================

  const handleForgotPassword = async e => {
    e.preventDefault()
    setResetError('')
    setResetMessage('')

    const emailValue = resetEmail.trim().toLowerCase()

    if (!emailValue) {
      setResetError('Please enter your email address.')
      return
    }

    try {
      setResetLoading(true)

      const result = await forgotPassword(emailValue)

      if (!result?.success) {
        setResetError(
          result?.message ||
          'Unable to send password reset OTP.'
        )
        return
      }

      setResetEmail(emailValue)
      setResetOtp('')
      setResetToken('')
      window.sessionStorage.removeItem('xaaj-reset-token')

      setResetMessage(
        'If the account exists, a 6-digit OTP has been sent to your email. It is valid for 10 minutes.'
      )

      navigate(
        `/reset-password?email=${encodeURIComponent(emailValue)}`
      )
    } catch (err) {
      console.error(
        'Forgot password error:',
        err
      )

      setResetError(
        err?.message ||
        'Unable to send password reset OTP. Please try again.'
      )
    } finally {
      setResetLoading(false)
    }
  }


  // ==========================================================
  // VERIFY PASSWORD RESET OTP
  // ==========================================================

  const handleVerifyResetOtp = async e => {
    e.preventDefault()
    setResetError('')
    setResetMessage('')

    const emailValue =
      resetEmail.trim() ||
      new URLSearchParams(location.search).get('email') ||
      ''

    if (!emailValue) {
      setResetError('Email address is required.')
      return
    }

    if (!/^\d{6}$/.test(resetOtp)) {
      setResetError('Please enter the 6-digit OTP.')
      return
    }

    try {
      setResetLoading(true)

      const result = await verifyResetOtp(
        emailValue,
        resetOtp
      )

      if (!result?.success || !result?.resetToken) {
        setResetError(
          result?.message ||
          'Invalid or expired OTP.'
        )
        return
      }

      setResetEmail(emailValue)
      setResetToken(result.resetToken)

      window.sessionStorage.setItem(
        'xaaj-reset-token',
        result.resetToken
      )

      setResetOtp('')
      setResetMessage(
        'OTP verified. Please create your new password.'
      )
    } catch (err) {
      console.error(
        'Reset OTP verification error:',
        err
      )

      setResetError(
        err?.message ||
        'Unable to verify OTP. Please try again.'
      )
    } finally {
      setResetLoading(false)
    }
  }


  // ==========================================================
  // SAVE NEW PASSWORD
  // ==========================================================

  const handleResetPassword = async e => {
    e.preventDefault()
    setResetError('')
    setResetMessage('')

    const emailValue =
      resetEmail.trim() ||
      new URLSearchParams(location.search).get('email') ||
      ''

    const tokenValue =
      resetToken ||
      window.sessionStorage.getItem('xaaj-reset-token') ||
      ''

    if (!emailValue || !tokenValue) {
      setResetError(
        'Your password reset session is missing. Please request a new OTP.'
      )
      return
    }

    if (resetPasswordValue.length < 8) {
      setResetError(
        'Password must be at least 8 characters.'
      )
      return
    }

    if (
      resetPasswordValue !==
      resetConfirmPassword
    ) {
      setResetError(
        'Passwords do not match.'
      )
      return
    }

    try {
      setResetLoading(true)

      const result = await resetPassword(
        emailValue,
        tokenValue,
        resetPasswordValue,
        resetConfirmPassword
      )

      if (!result?.success) {
        setResetError(
          result?.message ||
          'Unable to reset your password.'
        )
        return
      }

      window.sessionStorage.removeItem(
        'xaaj-reset-token'
      )

      setResetToken('')
      setResetOtp('')
      setResetPasswordValue('')
      setResetConfirmPassword('')
      setResetMessage(
        'Password updated successfully. You can now login.'
      )

      setEmail(emailValue)
      setPassword('')

      navigate('/account')
    } catch (err) {
      console.error(
        'Reset password error:',
        err
      )

      setResetError(
        err?.message ||
        'Unable to reset your password. Please try again.'
      )
    } finally {
      setResetLoading(false)
    }
  }


  // ==========================================================
  // BLOG
  // ==========================================================

  if (path === '/blog') {
    return <BlogPage />
  }

  if (path.startsWith('/blog/')) {
    const blogSlug = decodeURIComponent(
      path.slice('/blog/'.length)
    )

    return <BlogArticle slug={blogSlug} />
  }

  // ==========================================================
  // ADMIN
  // ==========================================================

  if (path === '/admin') {
    return (
      <React.Suspense fallback={<div style={{ padding: 40 }}>Loading admin...</div>}>
        <Admin />
      </React.Suspense>
    )
  }

  // ==========================================================
  // SHOP
  // ==========================================================

  if (path === '/shop') {
    return <Shop />
  }

  // ==========================================================
  // PRODUCT DETAILS
  // ==========================================================

  if (path.startsWith('/product/')) {
    return <Product />
  }

  // ==========================================================
  // CART
  // ==========================================================

  if (path === '/cart') {
    return <Cart />
  }

  // ==========================================================
  // WISHLIST
  // ==========================================================

  if (path === '/wishlist') {
    return <Cart wishlist />
  }

  // ==========================================================
  // ==========================================================
  // ABOUT US — PREMIUM BRAND EXPERIENCE
  // ==========================================================

  if (path === '/about') {
    return <Navigate to="/#brand-story" replace />
  }

  // ==========================================================
  // CHECKOUT
  // ==========================================================

  if (path === '/checkout') {

    if (isAdminPreview) {
      return (
        <SimplePage
          eyebrow="Admin Preview Mode"
          title="Checkout is disabled."
          showNewsletter={false}
        >
          <p className="lead">
            You are viewing the Noorika storefront from the
            Admin Live Store preview. Product purchasing,
            checkout and payment are disabled in this mode.
          </p>

          <Button
            to="/"
            onClick={() => {
              window.sessionStorage.removeItem(
                'xaaj-admin-preview'
              )
            }}
          >
            Back to store
          </Button>
        </SimplePage>
      )
    }

    // Checkout requires login.
    if (!user) {
      return (
        <SimplePage
          eyebrow="Sign in required"
          title="Please sign in to checkout."
          showNewsletter={false}
        >
          <p className="lead">
            Your cart is saved. Sign in to continue
            securely with your order and saved address.
          </p>

          <Button to="/account">
            Sign in to continue
          </Button>
        </SimplePage>
      )
    }

    return (
      <>
        <Header />

        <main className="noorika-checkout-page">
          <style>{`
            .noorika-checkout-page {
              --nc-ink: #30251e;
              --nc-muted: #827568;
              --nc-gold: #a77b43;
              --nc-line: #e8ddd0;
              --nc-paper: #fffdfb;
              min-height: 70vh;
              padding: 34px clamp(18px, 5vw, 76px) 76px;
              background: #f6f2ec;
              color: var(--nc-ink);
              font-family: Arial, sans-serif;
            }
            .noorika-checkout-shell {
              width: min(1240px, 100%);
              margin: 0 auto;
              display: grid;
              grid-template-columns: minmax(0, 1.16fr) minmax(350px, .9fr);
              align-items: start;
              gap: 26px;
            }
            .noorika-checkout-panel {
              min-width: 0;
              padding: clamp(24px, 3vw, 36px);
              border: 1px solid var(--nc-line);
              border-radius: 20px;
              background: var(--nc-paper);
              box-shadow: 0 12px 38px rgba(53, 39, 27, .045);
            }
            .noorika-checkout-kicker {
              display: block;
              margin-bottom: 12px;
              color: var(--nc-gold);
              font-size: 9px;
              font-weight: 700;
              letter-spacing: .23em;
              text-transform: uppercase;
            }
            .noorika-checkout-title {
              margin: 0;
              color: #30251e;
              font: 400 clamp(34px, 3.4vw, 46px)/1.08 Georgia, 'Times New Roman', serif;
              letter-spacing: -.035em;
            }
            .noorika-checkout-intro {
              margin: 10px 0 26px;
              color: var(--nc-muted);
              font: 13px/1.65 Arial, sans-serif;
            }
            .noorika-checkout-fields {
              display: grid;
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 17px 14px;
            }
            .noorika-checkout-field {
              display: flex;
              min-width: 0;
              flex-direction: column;
              gap: 8px;
            }
            .noorika-checkout-field.full { grid-column: 1 / -1; }
            .noorika-checkout-field label {
              color: #75685c;
              font-size: 9px;
              font-weight: 700;
              letter-spacing: .13em;
              text-transform: uppercase;
            }
            .noorika-checkout-field input {
              width: 100%;
              height: 54px;
              min-width: 0;
              padding: 0 15px;
              border: 1px solid #e5d9cc;
              border-radius: 9px;
              outline: none;
              background: #fff;
              color: #30251e;
              font: 13px Arial, sans-serif;
              transition: border-color .2s, box-shadow .2s;
            }
            .noorika-checkout-field input:focus {
              border-color: #b18a58;
              box-shadow: 0 0 0 3px rgba(177,138,88,.11);
            }
            .noorika-checkout-phone-control {
              display: flex;
              align-items: center;
              width: 100%;
              height: 54px;
              overflow: hidden;
              border: 1px solid #e5d9cc;
              border-radius: 9px;
              background: #fff;
              transition: border-color .2s, box-shadow .2s;
            }
            .noorika-checkout-phone-control:focus-within {
              border-color: #b18a58;
              box-shadow: 0 0 0 3px rgba(177,138,88,.11);
            }
            .noorika-checkout-phone-prefix {
              display: flex;
              align-items: center;
              align-self: stretch;
              flex: 0 0 auto;
              padding: 0 14px;
              border-right: 1px solid #eee5da;
              background: #faf7f2;
              color: #5e4b3b;
              font: 600 13px Arial, sans-serif;
            }
            .noorika-checkout-phone-control input,
            .noorika-checkout-phone-control input:focus {
              flex: 1;
              width: 100%;
              min-width: 0;
              height: 100%;
              padding: 0 14px;
              border: 0;
              border-radius: 0;
              outline: 0;
              box-shadow: none;
              background: transparent;
            }
            .noorika-checkout-phone-hint {
              display: block;
              margin-top: 6px;
              color: #897b6d;
              font: 10px/1.4 Arial, sans-serif;
            }
            .noorika-checkout-side {
              display: grid;
              gap: 18px;
            }
            .noorika-checkout-summary-head {
              display: flex;
              align-items: flex-start;
              justify-content: space-between;
              gap: 15px;
              margin-bottom: 25px;
            }
            .noorika-checkout-summary-head h2,
            .noorika-checkout-payment-head h2 {
              margin: 0;
              color: #30251e;
              font: 400 clamp(25px, 2.3vw, 31px)/1.15 Georgia, 'Times New Roman', serif;
              letter-spacing: -.025em;
            }
            .noorika-checkout-item-count {
              flex: 0 0 auto;
              padding: 8px 12px;
              border: 1px solid var(--nc-line);
              border-radius: 99px;
              color: #827568;
              font-size: 10px;
              font-weight: 600;
            }
            .noorika-checkout-items {
              display: grid;
              gap: 14px;
              margin-bottom: 22px;
            }
            .noorika-checkout-item {
              display: grid;
              grid-template-columns: 62px minmax(0, 1fr) auto;
              align-items: center;
              gap: 13px;
            }
            .noorika-checkout-item img {
              width: 62px;
              height: 68px;
              border: 1px solid #eee5dc;
              border-radius: 8px;
              background: #f4eee7;
              object-fit: cover;
            }
            .noorika-checkout-item-name {
              display: block;
              color: #382d25;
              font: 14px/1.4 Georgia, serif;
            }
            .noorika-checkout-item-qty {
              display: block;
              margin-top: 5px;
              color: #8a7d71;
              font-size: 11px;
            }
            .noorika-checkout-item-price {
              color: #3a3028;
              font-size: 12px;
              font-weight: 600;
              white-space: nowrap;
            }
            .noorika-checkout-summary-lines {
              display: grid;
              gap: 13px;
              padding-top: 19px;
              border-top: 1px solid #eee5dc;
            }
            .noorika-checkout-summary-line {
              display: flex;
              justify-content: space-between;
              gap: 16px;
              color: #63584e;
              font-size: 13px;
            }
            .noorika-checkout-summary-line strong {
              color: #3b3028;
              font-weight: 600;
            }
            .noorika-checkout-summary-total {
              margin-top: 2px;
              padding-top: 15px;
              border-top: 1px solid #e9dfd4;
              color: #30251e;
              font-size: 15px;
              font-weight: 700;
            }
            .noorika-checkout-payment-head {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 14px;
              margin-bottom: 22px;
            }
            .noorika-checkout-secure {
              display: inline-flex;
              align-items: center;
              gap: 6px;
              color: #89765f;
              font-size: 10px;
              white-space: nowrap;
            }
            .noorika-checkout-payment-options {
              display: grid;
              gap: 10px;
            }
            .noorika-checkout-payment-option {
              display: grid;
              grid-template-columns: 32px 38px minmax(0, 1fr) auto;
              align-items: center;
              gap: 12px;
              min-height: 76px;
              padding: 13px 14px;
              border: 1px solid #e8ddd0;
              border-radius: 11px;
              background: #fff;
              cursor: pointer;
              transition: border-color .2s, background .2s, box-shadow .2s;
            }
            .noorika-checkout-payment-option.selected {
              border-color: #b18a58;
              background: #faf7f2;
              box-shadow: 0 5px 18px rgba(74, 53, 32, .055);
            }
            .noorika-checkout-payment-option input {
              width: 17px;
              height: 17px;
              margin: 0 auto;
              accent-color: #3a2d23;
              cursor: pointer;
            }
            .noorika-checkout-payment-icon {
              display: grid;
              width: 38px;
              height: 38px;
              place-items: center;
              border: 1px solid #eee3d6;
              border-radius: 9px;
              color: #a77b43;
            }
            .noorika-checkout-payment-copy strong {
              display: block;
              color: #382d25;
              font-size: 12px;
              font-weight: 700;
            }
            .noorika-checkout-payment-copy small {
              display: block;
              margin-top: 5px;
              color: #8a7d71;
              font-size: 10px;
            }
            .noorika-checkout-selected {
              color: #9b7448;
              font-size: 9px;
              font-weight: 700;
              letter-spacing: .08em;
            }
            .noorika-checkout-submit {
              display: inline-flex;
              align-items: center;
              justify-content: space-between;
              gap: 25px;
              min-width: 155px;
              min-height: 49px;
              margin-top: 19px;
              padding: 0 20px;
              border: 0;
              border-radius: 0;
              background: #292724;
              color: #fff;
              font: 600 11px Arial, sans-serif;
              cursor: pointer;
              transition: background .2s, transform .2s;
            }
            .noorika-checkout-submit:hover { background: #9a7448; transform: translateY(-1px); }
            .noorika-checkout-submit:disabled { opacity: .65; cursor: wait; transform: none; }
            .noorika-checkout-error {
              margin: 16px 0 0;
              color: #b42318;
              font-size: 12px;
              line-height: 1.6;
            }
            .noorika-checkout-privacy {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 8px;
              color: #897d70;
              font-size: 10px;
              line-height: 1.5;
              text-align: center;
            }
            .noorika-checkout-empty {
              padding: 18px 0;
              color: #827568;
              font: 13px/1.6 Arial, sans-serif;
            }
            @media (max-width: 850px) {
              .noorika-checkout-shell { grid-template-columns: minmax(0, 1fr); max-width: 680px; }
              .noorika-checkout-side { grid-template-columns: minmax(0, 1fr); }
            }
            @media (max-width: 540px) {
              .noorika-checkout-page { padding: 22px 13px 48px; }
              .noorika-checkout-panel { padding: 22px 17px; border-radius: 14px; }
              .noorika-checkout-fields { grid-template-columns: 1fr; gap: 14px; }
              .noorika-checkout-field.full { grid-column: auto; }
              .noorika-checkout-field input { height: 51px; }
              .noorika-checkout-phone-control { height: 51px; }
              .noorika-checkout-phone-control input { height: 100%; }
              .noorika-checkout-payment-option { grid-template-columns: 25px 34px minmax(0, 1fr); gap: 9px; padding: 12px 10px; }
              .noorika-checkout-payment-icon { width: 34px; height: 34px; }
              .noorika-checkout-selected { display: none; }
              .noorika-checkout-item { grid-template-columns: 54px minmax(0, 1fr) auto; gap: 10px; }
              .noorika-checkout-item img { width: 54px; height: 60px; }
              .noorika-checkout-submit { width: 100%; }
            }
          `}</style>

          <div className="noorika-checkout-shell">
            <section className="noorika-checkout-panel" aria-labelledby="noorika-checkout-title">
              <span className="noorika-checkout-kicker">01 / Delivery</span>
              <h1 id="noorika-checkout-title" className="noorika-checkout-title">Where should we send it?</h1>
              <p className="noorika-checkout-intro">Please enter the details for your jewellery delivery.</p>

              <form id="noorika-checkout-form" onSubmit={handleCheckoutPayment}>
                <div className="noorika-checkout-fields">
                  <div className="noorika-checkout-field full">
                    <label htmlFor="checkout-email">Email address</label>
                    <input id="checkout-email" value={checkoutEmail} onChange={e => setCheckoutEmail(e.target.value)} placeholder="Email address" type="email" autoComplete="email" required />
                  </div>
                  <div className="noorika-checkout-field full">
                    <label htmlFor="checkout-name">Full name</label>
                    <input id="checkout-name" value={checkoutName} onChange={e => setCheckoutName(e.target.value)} placeholder="Full name" autoComplete="name" required />
                  </div>
                  <div className="noorika-checkout-field full">
                    <label htmlFor="checkout-phone">Phone number</label>
                    <div className="noorika-checkout-phone-control">
                      <span className="noorika-checkout-phone-prefix" aria-hidden="true">+91</span>
                      <input
                        id="checkout-phone"
                        value={checkoutPhone}
                        onChange={e => setCheckoutPhone(normalizeIndiaPhone(e.target.value))}
                        placeholder="10-digit mobile number"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        pattern="[6-9][0-9]{9}"
                        aria-describedby="checkout-phone-hint"
                        required
                      />
                    </div>
                    <small id="checkout-phone-hint" className="noorika-checkout-phone-hint">
                      Enter your 10-digit mobile number
                    </small>
                  </div>
                  <div className="noorika-checkout-field full">
                    <label htmlFor="checkout-address">Street address</label>
                    <input id="checkout-address" value={checkoutAddress} onChange={e => setCheckoutAddress(e.target.value)} placeholder="House no., street, area" autoComplete="street-address" required />
                  </div>
                  <div className="noorika-checkout-field">
                    <label htmlFor="checkout-city">City</label>
                    <input id="checkout-city" value={checkoutCity} onChange={e => setCheckoutCity(e.target.value)} placeholder="City" autoComplete="address-level2" required />
                  </div>
                  <div className="noorika-checkout-field">
                    <label htmlFor="checkout-state">State</label>
                    <input id="checkout-state" value={checkoutState} onChange={e => setCheckoutState(e.target.value)} placeholder="State" autoComplete="address-level1" required />
                  </div>
                  <div className="noorika-checkout-field full">
                    <label htmlFor="checkout-pin">PIN code</label>
                    <input id="checkout-pin" value={checkoutPin} onChange={e => setCheckoutPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit PIN code" inputMode="numeric" autoComplete="postal-code" required />
                  </div>
                </div>
              </form>
            </section>

            <aside className="noorika-checkout-side">
              <section className="noorika-checkout-panel" aria-labelledby="noorika-summary-title">
                <div className="noorika-checkout-summary-head">
                  <div>
                    <span className="noorika-checkout-kicker">Your selection</span>
                    <h2 id="noorika-summary-title">Order summary</h2>
                  </div>
                  <span className="noorika-checkout-item-count">{cart.length} {cart.length === 1 ? 'item' : 'items'}</span>
                </div>

                {cart.length > 0 ? (
                  <div className="noorika-checkout-items">
                    {cart.map((item, index) => {
                      const itemImage = normalizeNoorikaImageSource(item.image || item.images?.[0] || item.thumbnail)
                      const itemQuantity = Number(item.qty || 1)
                      return (
                        <div className="noorika-checkout-item" key={item.id || item._id || item.slug || index}>
                          {itemImage ? <img src={optimizeImageUrl(itemImage, 200)} alt={item.name || 'Jewellery item'} loading="lazy" decoding="async" /> : <span className="noorika-checkout-item-image" aria-hidden="true" />}
                          <div>
                            <span className="noorika-checkout-item-name">{item.name || 'Jewellery'}</span>
                            <span className="noorika-checkout-item-qty">Qty: {itemQuantity}</span>
                          </div>
                          <strong className="noorika-checkout-item-price">{money((Number(item.price) || 0) * itemQuantity)}</strong>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="noorika-checkout-empty">Your shopping bag is currently empty.</p>
                )}

                <div className="noorika-checkout-summary-lines">
                  <div className="noorika-checkout-summary-line"><span>Subtotal</span><strong>{money(total)}</strong></div>
                  <div className="noorika-checkout-summary-line"><span>Shipping</span><strong>{Number(total) >= 999 ? 'Complimentary' : 'Charges may apply'}</strong></div>
                  <div className="noorika-checkout-summary-line noorika-checkout-summary-total"><span>Total</span><strong>{money(total)}</strong></div>
                </div>
              </section>

              <section className="noorika-checkout-panel" aria-labelledby="noorika-payment-title">
                <div className="noorika-checkout-payment-head">
                  <div>
                    <span className="noorika-checkout-kicker">02 / Secure payment</span>
                    <h2 id="noorika-payment-title">Payment method</h2>
                  </div>
                  <span className="noorika-checkout-secure"><ShieldCheck size={14} /> Secure</span>
                </div>

                <div className="noorika-checkout-payment-options">
                  <label className={`noorika-checkout-payment-option ${paymentMethod === 'razorpay' ? 'selected' : ''}`}>
                    <input type="radio" name="paymentMethod" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
                    <span className="noorika-checkout-payment-icon"><ShieldCheck size={19} /></span>
                    <span className="noorika-checkout-payment-copy"><strong>Online Payment</strong><small>Pay securely using Razorpay</small></span>
                    {paymentMethod === 'razorpay' && <span className="noorika-checkout-selected">SELECTED</span>}
                  </label>

                  <label className={`noorika-checkout-payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                    <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                    <span className="noorika-checkout-payment-icon"><Truck size={19} /></span>
                    <span className="noorika-checkout-payment-copy"><strong>Cash on Delivery</strong><small>Pay when your order is delivered</small></span>
                    {paymentMethod === 'cod' && <span className="noorika-checkout-selected">SELECTED</span>}
                  </label>
                </div>

                {paymentError && <p className="noorika-checkout-error" role="alert">{paymentError}</p>}

                <button type="submit" form="noorika-checkout-form" className="noorika-checkout-submit" disabled={paymentLoading || cart.length === 0}>
                  <span>{paymentLoading ? paymentMethod === 'cod' ? 'Placing Order...' : 'Opening Razorpay...' : paymentMethod === 'cod' ? 'Place Order' : 'Pay securely'}</span>
                  <ArrowRight size={16} />
                </button>
              </section>

              <p className="noorika-checkout-privacy"><ShieldCheck size={14} /> Your details are used only to fulfil this order.</p>
            </aside>
          </div>
        </main>

        <Footer />
      </>
    )
  }

  // ==========================================================
  // ORDER CONFIRMATION
  // ==========================================================

  if (path === '/order-confirmation') {
    let confirmedOrder = null
    try {
      confirmedOrder = JSON.parse(
        window.sessionStorage.getItem('xaaj-last-order') || 'null'
      )
    } catch {
      confirmedOrder = null
    }

    const orderReference =
      confirmedOrder?.orderNumber ||
      confirmedOrder?.orderId ||
      confirmedOrder?._id ||
      confirmedOrder?.id ||
      ''

    const displayReference = orderReference
      ? String(orderReference).slice(-8).toUpperCase()
      : ''

    const orderTotal = Number(
      confirmedOrder?.total ??
      confirmedOrder?.totalAmount ??
      confirmedOrder?.grandTotal ??
      confirmedOrder?.amount ??
      0
    )

    return (
      <>
        <Header />
        <style>{`
          .noorika-order-success {
            --success-ink: #292019;
            --success-muted: #817366;
            --success-gold: #b18a58;
            min-height: min(760px, calc(100vh - 105px));
            display: grid;
            place-items: center;
            padding: clamp(54px, 8vw, 104px) 22px;
            overflow: hidden;
            position: relative;
            isolation: isolate;
            background:
              radial-gradient(ellipse at 50% 38%, rgba(190,158,116,.16), transparent 34%),
              linear-gradient(145deg, #fbf8f3 0%, #f4eee5 52%, #eee4d8 100%);
            color: var(--success-ink);
          }
          .noorika-order-success::before,
          .noorika-order-success::after {
            content: "";
            position: absolute;
            z-index: -1;
            width: 310px;
            height: 310px;
            border: 1px solid rgba(177,138,88,.19);
            border-radius: 50%;
            pointer-events: none;
          }
          .noorika-order-success::before {
            top: -190px;
            left: -120px;
            box-shadow: 0 0 0 28px rgba(177,138,88,.035), 0 0 0 58px rgba(177,138,88,.025);
          }
          .noorika-order-success::after {
            right: -170px;
            bottom: -220px;
            width: 420px;
            height: 420px;
            box-shadow: 0 0 0 32px rgba(177,138,88,.035), 0 0 0 66px rgba(177,138,88,.025);
          }
          .noorika-success-card {
            width: min(100%, 700px);
            text-align: center;
            animation: noorika-success-rise .8s cubic-bezier(.2,.75,.25,1) both;
          }
          .noorika-success-emblem {
            width: 112px;
            height: 112px;
            margin: 0 auto 30px;
            display: grid;
            place-items: center;
            position: relative;
            border: 1px solid rgba(177,138,88,.5);
            border-radius: 50%;
            background: rgba(255,253,249,.72);
            box-shadow: 0 16px 45px rgba(75,54,32,.09), inset 0 0 0 8px rgba(177,138,88,.07);
            animation: noorika-success-emblem .9s .12s cubic-bezier(.16,1,.3,1) both;
          }
          .noorika-success-emblem::before,
          .noorika-success-emblem::after {
            content: "";
            position: absolute;
            inset: -10px;
            border: 1px solid rgba(177,138,88,.28);
            border-radius: 50%;
            animation: noorika-success-ring 1.2s .25s ease-out both;
          }
          .noorika-success-emblem::after {
            inset: -20px;
            opacity: .55;
            animation-delay: .4s;
          }
          .noorika-success-check {
            width: 55px;
            height: 55px;
            display: grid;
            place-items: center;
            border-radius: 50%;
            background: #9b784d;
            color: #fffdf9;
            transform: scale(0);
            animation: noorika-success-check .48s .48s cubic-bezier(.18,.89,.32,1.35) forwards;
          }
          .noorika-success-check svg {
            width: 27px;
            height: 27px;
            stroke-width: 2;
            stroke-dasharray: 40;
            stroke-dashoffset: 40;
            animation: noorika-success-draw .55s .85s ease forwards;
          }
          .noorika-success-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 17px;
            color: #9a754a;
            font: 600 10px/1 Arial,sans-serif;
            letter-spacing: .3em;
            text-transform: uppercase;
          }
          .noorika-success-eyebrow::before,
          .noorika-success-eyebrow::after {
            content: "";
            width: 25px;
            height: 1px;
            background: #c4a47d;
          }
          .noorika-success-card h1 {
            margin: 0;
            color: #2b211a;
            font: 400 clamp(42px, 6.2vw, 76px)/1.02 Georgia, 'Times New Roman', serif;
            letter-spacing: -.045em;
          }
          .noorika-success-copy {
            max-width: 490px;
            margin: 20px auto 0;
            color: #77695d;
            font: 15px/1.85 Georgia, 'Times New Roman', serif;
          }
          .noorika-success-order {
            display: inline-flex;
            align-items: center;
            gap: 12px;
            margin: 28px auto 0;
            padding: 12px 18px;
            border: 1px solid #e1d4c4;
            background: rgba(255,253,249,.64);
            color: #695847;
            font: 10px/1.3 Arial,sans-serif;
            letter-spacing: .12em;
            text-transform: uppercase;
          }
          .noorika-success-order strong {
            color: #33271e;
            font-size: 11px;
            letter-spacing: .08em;
          }
          .noorika-success-actions {
            display: flex;
            justify-content: center;
            flex-wrap: wrap;
            gap: 12px;
            margin-top: 36px;
          }
          .noorika-success-primary,
          .noorika-success-secondary {
            min-height: 48px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 17px;
            padding: 0 23px;
            text-decoration: none;
            font: 600 10px/1 Arial,sans-serif;
            letter-spacing: .12em;
            text-transform: uppercase;
            transition: background .2s ease, color .2s ease, border-color .2s ease, transform .2s ease;
          }
          .noorika-success-primary {
            background: #292521;
            border: 1px solid #292521;
            color: #fff;
          }
          .noorika-success-primary:hover {
            background: #9b784d;
            border-color: #9b784d;
            transform: translateY(-2px);
          }
          .noorika-success-secondary {
            border: 1px solid #cdbda9;
            color: #514438;
            background: rgba(255,253,249,.4);
          }
          .noorika-success-secondary:hover {
            border-color: #9b784d;
            color: #9b784d;
          }
          .noorika-success-footnote {
            margin: 30px 0 0;
            color: #948679;
            font: 11px/1.7 Arial,sans-serif;
          }
          @keyframes noorika-success-rise {
            from { opacity: 0; transform: translateY(22px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes noorika-success-emblem {
            from { opacity: 0; transform: scale(.72) rotate(-12deg); }
            to { opacity: 1; transform: scale(1) rotate(0); }
          }
          @keyframes noorika-success-ring {
            0% { opacity: 0; transform: scale(.82); }
            45% { opacity: .8; }
            100% { opacity: 0; transform: scale(1.18); }
          }
          @keyframes noorika-success-check {
            to { transform: scale(1); }
          }
          @keyframes noorika-success-draw {
            to { stroke-dashoffset: 0; }
          }
          @media(max-width: 600px) {
            .noorika-order-success { min-height: 620px; padding: 64px 20px; }
            .noorika-success-emblem { width: 96px; height: 96px; margin-bottom: 27px; }
            .noorika-success-check { width: 48px; height: 48px; }
            .noorika-success-card h1 { font-size: clamp(40px, 12vw, 56px); }
            .noorika-success-copy { font-size: 14px; }
            .noorika-success-actions { flex-direction: column; align-items: stretch; max-width: 300px; margin: 30px auto 0; }
            .noorika-success-primary, .noorika-success-secondary { width: 100%; }
          }
          @media(prefers-reduced-motion: reduce) {
            .noorika-success-card, .noorika-success-emblem, .noorika-success-emblem::before,
            .noorika-success-emblem::after, .noorika-success-check, .noorika-success-check svg {
              animation: none !important;
              transform: none !important;
              opacity: 1 !important;
              stroke-dashoffset: 0 !important;
            }
          }
        `}</style>

        <main className="noorika-order-success">
          <section className="noorika-success-card" aria-labelledby="noorika-success-title">
            <div className="noorika-success-emblem" aria-hidden="true">
              <span className="noorika-success-check">
                <Check />
              </span>
            </div>

            <span className="noorika-success-eyebrow">Order confirmed</span>
            <h1 id="noorika-success-title">A little joy is<br />on its way.</h1>
            <p className="noorika-success-copy">
              Thank you for choosing Noorika. Your order has been placed successfully.
              We are preparing your pieces with care and will keep you updated as they make their way to you.
            </p>

            {displayReference && (
              <div className="noorika-success-order">
                Order reference <strong>#{displayReference}</strong>
              </div>
            )}

            <div className="noorika-success-actions">
              <Link className="noorika-success-primary" to="/shop">
                Continue shopping <ArrowRight size={15} />
              </Link>
              <Link className="noorika-success-secondary" to="/account">
                View my account
              </Link>
            </div>

            <p className="noorika-success-footnote">
              A confirmation with your order details will be sent to your registered email.
            </p>
          </section>
        </main>
        <Footer />
      </>
    )
  }

  // ==========================================================
  // EMAIL VERIFICATION
  // ==========================================================

  if (path === '/verify-email') {
    const queryEmail =
      new URLSearchParams(location.search).get('email') || ''

    const verificationEmail =
      otpEmail || queryEmail

    return (
      <>
        <Header />

        <style>{`
          .noorika-otp-page {
            min-height: calc(100vh - 105px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 48px 20px;
            background:
              radial-gradient(circle at 15% 15%, rgba(190,157,112,.13), transparent 34%),
              radial-gradient(circle at 85% 85%, rgba(126,75,45,.09), transparent 32%),
              #f6f1e9;
          }
          .noorika-otp-backdrop {
            position: fixed;
            inset: 0;
            z-index: 1500;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(25,20,16,.58);
            backdrop-filter: blur(5px);
            animation: noorika-otp-fade .22s ease both;
          }
          .noorika-otp-modal {
            position: relative;
            width: min(100%, 510px);
            padding: clamp(30px, 5vw, 48px);
            background: #fcfaf6;
            border: 1px solid rgba(177,138,88,.32);
            box-shadow: 0 28px 90px rgba(20,14,10,.28);
            text-align: center;
            animation: noorika-otp-rise .3s cubic-bezier(.2,.75,.25,1) both;
          }
          .noorika-otp-close {
            position: absolute;
            top: 15px;
            right: 15px;
            display: grid;
            place-items: center;
            width: 34px;
            height: 34px;
            border: 1px solid #e8dfd4;
            border-radius: 50%;
            background: transparent;
            color: #51463b;
            cursor: pointer;
            transition: background .2s ease, border-color .2s ease;
          }
          .noorika-otp-close:hover { background: #f1e9df; border-color: #c6a77f; }
          .noorika-otp-icon {
            display: grid;
            place-items: center;
            width: 58px;
            height: 58px;
            margin: 0 auto 22px;
            border: 1px solid #d8c2a5;
            border-radius: 50%;
            color: #987347;
            background: #f5eee4;
          }
          .noorika-otp-kicker {
            display: block;
            margin-bottom: 12px;
            color: #a16f3e;
            font: 600 9px/1.4 Arial,sans-serif;
            letter-spacing: .27em;
            text-transform: uppercase;
          }
          .noorika-otp-modal h1 {
            margin: 0;
            color: #292019;
            font: 400 clamp(32px, 5vw, 43px)/1.08 Georgia,'Times New Roman',serif;
            letter-spacing: -.035em;
          }
          .noorika-otp-description {
            max-width: 370px;
            margin: 15px auto 0;
            color: #75695e;
            font: 13px/1.8 Arial,sans-serif;
          }
          .noorika-otp-email {
            display: block;
            margin-top: 5px;
            color: #34291f;
            font-weight: 600;
            overflow-wrap: anywhere;
          }
          .noorika-otp-form {
            display: grid;
            gap: 13px;
            margin-top: 28px;
            text-align: left;
          }
          .noorika-otp-form label {
            color: #6d5e50;
            font: 600 9px Arial,sans-serif;
            letter-spacing: .16em;
            text-transform: uppercase;
          }
          .noorika-otp-form input {
            width: 100%;
            min-height: 58px;
            padding: 12px 16px;
            border: 1px solid #ded3c6;
            outline: none;
            background: #fff;
            color: #2a211a;
            font: 500 23px/1 Arial,sans-serif;
            letter-spacing: .55em;
            text-align: center;
            transition: border-color .2s, box-shadow .2s;
          }
          .noorika-otp-form input:focus {
            border-color: #a98255;
            box-shadow: 0 0 0 3px rgba(169,130,85,.12);
          }
          .noorika-otp-feedback {
            margin: 0;
            font: 12px/1.6 Arial,sans-serif;
            text-align: center;
          }
          .noorika-otp-submit {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            width: 100%;
            min-height: 51px;
            margin-top: 4px;
            border: 0;
            background: #292722;
            color: #fff;
            font: 600 10px Arial,sans-serif;
            letter-spacing: .16em;
            text-transform: uppercase;
            cursor: pointer;
            transition: background .2s ease;
          }
          .noorika-otp-submit:hover:not(:disabled) { background: #8d673f; }
          .noorika-otp-submit:disabled { opacity: .65; cursor: wait; }
          .noorika-otp-resend {
            display: block;
            margin: 4px auto 0;
            padding: 8px 12px;
            border: 0;
            background: transparent;
            color: #80613f;
            font: 500 11px Arial,sans-serif;
            text-decoration: underline;
            text-underline-offset: 4px;
            cursor: pointer;
          }
          .noorika-otp-resend:disabled { opacity: .55; cursor: wait; }
          .noorika-otp-footnote {
            margin: 17px 0 0;
            color: #94877a;
            font: 10px/1.6 Arial,sans-serif;
          }
          @keyframes noorika-otp-fade { from { opacity: 0; } to { opacity: 1; } }
          @keyframes noorika-otp-rise {
            from { opacity: 0; transform: translateY(13px) scale(.985); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @media(max-width:520px) {
            .noorika-otp-page { min-height: calc(100vh - 95px); padding: 20px 12px; }
            .noorika-otp-backdrop { padding: 14px; }
            .noorika-otp-modal { padding: 42px 22px 28px; }
            .noorika-otp-modal h1 { font-size: 34px; }
            .noorika-otp-description { font-size: 12px; }
            .noorika-otp-form input { min-height: 54px; }
          }
          @media(prefers-reduced-motion:reduce) {
            .noorika-otp-backdrop,.noorika-otp-modal { animation: none; }
          }
        `}</style>

        <main className="noorika-otp-page">
          <div
            className="noorika-otp-backdrop"
            role="presentation"
          >
            <section
              className="noorika-otp-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="noorika-otp-title"
              aria-describedby="noorika-otp-description"
            >
              <button
                type="button"
                className="noorika-otp-close"
                onClick={() => navigate('/login')}
                aria-label="Close email verification"
              >
                <X size={17} />
              </button>

              <div className="noorika-otp-icon" aria-hidden="true">
                <Mail size={25} strokeWidth={1.4} />
              </div>

              <span className="noorika-otp-kicker">NOORIKA JEWELS · ACCOUNT SECURITY</span>
              <h1 id="noorika-otp-title">Verify your email</h1>

              <p className="noorika-otp-description" id="noorika-otp-description">
                We have sent a 6-digit verification code to
                <span className="noorika-otp-email">
                  {verificationEmail || 'your email address'}
                </span>
                Enter the code below to activate your account.
              </p>

              <form
                className="noorika-otp-form"
                onSubmit={handleVerifyEmail}
              >
                <label htmlFor="noorika-email-otp">6-digit verification code</label>
                <input
                  id="noorika-email-otp"
                  value={otp}
                  onChange={e =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="••••••"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  required
                />

                {otpError && (
                  <p className="noorika-otp-feedback" style={{ color: '#b42318' }} role="alert">
                    {otpError}
                  </p>
                )}

                {otpMessage && (
                  <p className="noorika-otp-feedback" style={{ color: '#47734e' }} role="status">
                    {otpMessage}
                  </p>
                )}

                <button
                  type="submit"
                  className="noorika-otp-submit"
                  disabled={otpLoading}
                >
                  {otpLoading ? 'Verifying...' : 'Verify email'}
                  <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  className="noorika-otp-resend"
                  onClick={handleResendOtp}
                  disabled={otpResending}
                >
                  {otpResending ? 'Sending a new code...' : 'Didn’t receive the code? Resend OTP'}
                </button>
              </form>

              <p className="noorika-otp-footnote">
                For your security, this verification code expires in 10 minutes.
              </p>
            </section>
          </div>
        </main>

        <Footer />
      </>
    )
  }


  // FORGOT PASSWORD / RESET PASSWORD
  // ==========================================================

  if (path === '/forgot-password') {
    const queryEmail =
      new URLSearchParams(location.search).get('email') || ''

    const currentEmail =
      resetEmail || queryEmail

    return (
      <SimplePage
        eyebrow="Account security"
        title="Forgot your password?"
      >
        <p className="lead">
          Enter your registered email address and we will
          send you a 6-digit OTP to reset your password.
        </p>

        <form
          className="checkout-form"
          onSubmit={handleForgotPassword}
        >
          <input
            value={currentEmail}
            onChange={e => setResetEmail(e.target.value)}
            type="email"
            placeholder="Email address"
            autoComplete="email"
            required
          />

          {resetError && (
            <p style={{ color: '#b42318', margin: '0' }}>
              {resetError}
            </p>
          )}

          {resetMessage && (
            <p style={{ margin: '0' }}>
              {resetMessage}
            </p>
          )}

          <button
            type="submit"
            className="button"
            disabled={resetLoading}
          >
            {resetLoading
              ? 'Sending OTP...'
              : 'Send OTP'}
            <ArrowRight size={15} />
          </button>

          <button
            type="button"
            className="button button-light"
            onClick={() => navigate('/account')}
          >
            Back to login
            <ArrowRight size={15} />
          </button>
        </form>
      </SimplePage>
    )
  }


  if (path === '/reset-password') {
    const queryEmail =
      new URLSearchParams(location.search).get('email') || ''

    const currentEmail =
      resetEmail || queryEmail

    const hasResetToken =
      Boolean(
        resetToken ||
        window.sessionStorage.getItem('xaaj-reset-token')
      )

    if (!hasResetToken) {
      return (
        <SimplePage
          eyebrow="Password reset"
          title="Verify your email."
        >
          <p className="lead">
            Enter the 6-digit OTP sent to{' '}
            <strong>{currentEmail || 'your email'}</strong>.
            The OTP is valid for 10 minutes.
          </p>

          <form
            className="checkout-form"
            onSubmit={handleVerifyResetOtp}
          >
            <input
              value={currentEmail}
              onChange={e => setResetEmail(e.target.value)}
              type="email"
              placeholder="Email address"
              autoComplete="email"
              required
            />

            <input
              value={resetOtp}
              onChange={e =>
                setResetOtp(
                  e.target.value
                    .replace(/\D/g, '')
                    .slice(0, 6)
                )
              }
              placeholder="6-digit OTP"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />

            {resetError && (
              <p style={{ color: '#b42318', margin: '0' }}>
                {resetError}
              </p>
            )}

            {resetMessage && (
              <p style={{ margin: '0' }}>
                {resetMessage}
              </p>
            )}

            <button
              type="submit"
              className="button"
              disabled={resetLoading}
            >
              {resetLoading
                ? 'Verifying...'
                : 'Verify OTP'}
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              className="button button-light"
              onClick={() => navigate('/forgot-password')}
            >
              Request new OTP
              <ArrowRight size={15} />
            </button>
          </form>
        </SimplePage>
      )
    }

    return (
      <SimplePage
        eyebrow="Password reset"
        title="Create a new password."
      >
        <p className="lead">
          Create a new password for{' '}
          <strong>{currentEmail}</strong>.
        </p>

        <form
          className="checkout-form"
          onSubmit={handleResetPassword}
        >
          <input
            value={resetPasswordValue}
            onChange={e =>
              setResetPasswordValue(e.target.value)
            }
            type="password"
            placeholder="New password (minimum 8 characters)"
            autoComplete="new-password"
            required
          />

          <input
            value={resetConfirmPassword}
            onChange={e =>
              setResetConfirmPassword(e.target.value)
            }
            type="password"
            placeholder="Confirm new password"
            autoComplete="new-password"
            required
          />

          {resetError && (
            <p style={{ color: '#b42318', margin: '0' }}>
              {resetError}
            </p>
          )}

          {resetMessage && (
            <p style={{ margin: '0' }}>
              {resetMessage}
            </p>
          )}

          <button
            type="submit"
            className="button"
            disabled={resetLoading}
          >
            {resetLoading
              ? 'Updating password...'
              : 'Update password'}
            <ArrowRight size={15} />
          </button>
        </form>
      </SimplePage>
    )
  }


  // ==========================================================
  // ACCOUNT / LOGIN
  // ==========================================================

      const authStyles = `
      .wood-auth-page{min-height:100vh;display:grid;grid-template-columns:minmax(0,1.08fr) minmax(460px,.82fr);background:#f7f5f0;color:#28251f}
      .wood-auth-visual{position:relative;min-height:100vh;overflow:hidden;background:#39291c}
      .wood-auth-visual:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,17,14,.18),rgba(18,17,14,.02) 35%,rgba(18,17,14,.72))}
      .wood-auth-visual img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
      .wood-auth-brand{position:absolute;z-index:1;top:42px;left:clamp(24px,5vw,76px);color:#fff;text-decoration:none;font-family:Georgia,serif;font-size:24px;letter-spacing:.24em}
      .wood-auth-brand small{display:block;margin-top:10px;font:9px/1.5 Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase}
      .wood-auth-story{position:absolute;z-index:1;left:clamp(24px,5vw,76px);right:34px;bottom:clamp(42px,9vh,100px);color:#fff}
      .wood-auth-kicker{font:10px Arial,sans-serif;letter-spacing:.25em;text-transform:uppercase;color:#e5d5bf}
      .wood-auth-story h2{max-width:520px;margin:20px 0;font:400 clamp(44px,5vw,76px)/.99 Georgia,serif;letter-spacing:-.045em}
      .wood-auth-story p{font:11px/2 Arial,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#e6ded2}
      .wood-auth-panel{display:flex;align-items:center;justify-content:center;padding:48px clamp(28px,5vw,82px);min-width:0;background:radial-gradient(ellipse at top right,rgba(221,209,190,.22),transparent 42%),#f7f5f0}
      .wood-auth-inner{width:100%;max-width:470px}
      .wood-auth-back{display:flex;justify-content:flex-end;margin-bottom:34px}
      .wood-auth-back a{font:12px Arial,sans-serif;color:#514536;text-decoration:none}
      .wood-auth-mark{text-align:center;margin-bottom:30px}
      .wood-auth-mark strong{font:400 25px Georgia,serif;letter-spacing:.28em}
      .wood-auth-mark span{display:block;margin-top:9px;font:9px Arial,sans-serif;letter-spacing:.23em;text-transform:uppercase;color:#827564}
      .wood-auth-rule{width:46px;height:1px;background:#a68c6c;margin:22px auto}
      .wood-auth-heading{margin:0;text-align:center;font:400 clamp(34px,3.4vw,48px)/1.12 Georgia,serif;letter-spacing:-.035em;color:#2d261e}
      .wood-auth-intro{max-width:410px;margin:12px auto 30px;text-align:center;font:15px/1.65 Georgia,serif;color:#887b6b}
      .wood-auth-form{display:grid;gap:17px}
      .wood-auth-phone-row{display:grid;grid-template-columns:minmax(0, .82fr) minmax(0, 1.18fr);gap:10px;width:100%;align-items:stretch}
      .wood-auth-phone-row select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;height:52px;padding:0 12px;border:1px solid #d8d0c4;border-radius:0;background:#fffdf9;font:12px Arial,sans-serif;color:#30291f;outline:none;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
      .wood-auth-phone-row select:focus{border-color:#6d5438;box-shadow:0 0 0 3px rgba(109,84,56,.08)}
      .wood-auth-phone-row input{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;height:52px;padding:0 15px;border:1px solid #d8d0c4;border-radius:0;background:#fffdf9;font:13px Arial,sans-serif;color:#30291f;outline:none;transition:border-color .2s,background .2s,box-shadow .2s}
      .wood-auth-phone-row input:focus{border-color:#6d5438;background:#fff;box-shadow:0 0 0 3px rgba(109,84,56,.08)}
      .wood-auth-fields-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      /* Registration name and phone use separate full-width rows so the phone controls never get squeezed. */
      .wood-auth-register-top{grid-template-columns:minmax(0,1fr)}
      .wood-auth-register-top .wood-auth-field{width:100%;min-width:0}
      .wood-auth-field{display:grid;gap:8px;min-width:0}
      .wood-auth-field label{font:9px Arial,sans-serif;letter-spacing:.19em;text-transform:uppercase;color:#5c5145}
      .wood-auth-field input{width:100%;min-width:0;box-sizing:border-box;height:51px;padding:0 15px;border:1px solid #d8d0c4;border-radius:0;background:rgba(255,255,255,.72);font:13px Arial,sans-serif;color:#30291f;outline:none;transition:border-color .2s,background .2s,box-shadow .2s}
      .wood-auth-field input:focus{border-color:#6d5438;background:#fff;box-shadow:0 0 0 3px rgba(109,84,56,.08)}
      .wood-auth-submit{display:flex;align-items:center;justify-content:center;gap:12px;min-height:54px;width:100%;margin-top:3px;border:1px solid #292923;border-radius:0;background:#292923;color:#fff;font:10px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;cursor:pointer;transition:background .2s}
      .wood-auth-submit:hover{background:#4a4032;border-color:#4a4032}
      .wood-auth-submit:disabled{opacity:.65;cursor:wait}
      .wood-auth-links{display:flex;justify-content:space-between;gap:14px;margin-top:17px;font:12px Arial,sans-serif;color:#766a5a}
      .wood-auth-links a{color:#3b2b1b;text-underline-offset:3px}
      .wood-auth-bottom{text-align:center;margin:26px 0 0;font:13px Georgia,serif;color:#766a5a}
      .wood-auth-bottom a{margin-left:5px;color:#30271d;text-underline-offset:4px}
      .wood-auth-error{margin:0;padding:12px 14px;background:#f7eae6;border:1px solid #e5c8bd;color:#a23b28;font:12px/1.5 Arial,sans-serif}
      .wood-auth-legal{margin:18px 0 0;text-align:center;font:10px/1.7 Arial,sans-serif;color:#988b7a}
      @media(max-width:900px){.wood-auth-page{grid-template-columns:minmax(0,.82fr) minmax(420px,1fr)}.wood-auth-panel{padding:34px 28px}.wood-auth-story h2{font-size:46px}}
      @media(max-width:680px){
        .wood-auth-page{display:flex;flex-direction:column;min-height:100svh;background:#fbf8f2;padding:0;}
        .wood-auth-visual,.tpe-auth-visual{display:none!important;}
        .wood-auth-panel{flex:1;min-height:100svh;box-sizing:border-box;padding:28px 18px 34px;background:#fbf8f2;display:flex;align-items:center;justify-content:center;}
        .wood-auth-inner{width:100%;max-width:430px;box-sizing:border-box;padding:clamp(22px,6vw,32px) clamp(18px,5vw,28px);background:#fff;border:1px solid #e8dfd2;box-shadow:0 14px 42px rgba(48,34,27,.055);}
        .wood-auth-back{margin-bottom:24px;}
        .wood-auth-back a{font-size:11px;color:#796b60;}
        .wood-auth-mark{margin-bottom:24px;}
        .wood-auth-mark strong{font-size:clamp(16px,4.2vw,21px);letter-spacing:.2em;}
        .wood-auth-mark span{font-size:8px;letter-spacing:.2em;}
        .wood-auth-rule{margin:18px auto;}
        .wood-auth-heading{font-size:35px;}
        .wood-auth-intro{font-size:13px;line-height:1.65;margin:10px auto 22px;}
        .wood-auth-fields-two{gap:10px;}
        .wood-auth-phone-row{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:8px;}
        .wood-auth-phone-row select{padding:0 8px;font-size:11px;}
        .wood-auth-phone-row input{padding:0 11px;}
        .wood-auth-form{gap:14px;}
        .wood-auth-field label{font-size:8px;letter-spacing:.16em;}
        .wood-auth-field input{height:49px;background:#fff;}
        .wood-auth-submit{min-height:51px;background:#30221b;border-color:#30221b;}
        .wood-auth-links{font-size:11px;gap:10px;}
        .wood-auth-bottom{font-size:12px;margin-top:22px;}
        .wood-auth-legal{font-size:9px;margin-top:15px;}
      }
      .tpe-auth-visual{background:#eee6dc}
      .tpe-auth-visual:after{background:linear-gradient(180deg,rgba(35,25,17,.04) 0%,rgba(35,25,17,0) 36%,rgba(35,25,17,.68) 100%)}
      .tpe-auth-visual .wood-auth-visual-image-shell{position:absolute;inset:0;width:100%;height:100%;display:block}
      .tpe-auth-visual .wood-auth-visual-image{object-fit:cover;object-position:center 52%;width:100%;height:100%}
      .tpe-auth-image-wash{position:absolute;inset:0;z-index:0;background:linear-gradient(90deg,rgba(248,242,233,.10),transparent 62%);pointer-events:none}
      .tpe-auth-brand{max-width:calc(100% - 48px);font-size:clamp(15px,1.45vw,22px);letter-spacing:.18em;line-height:1.4;text-shadow:0 1px 18px rgba(0,0,0,.16)}
      .tpe-auth-brand small{letter-spacing:.22em;font-size:9px}
      .tpe-auth-story h2{max-width:600px;font-size:clamp(44px,5.1vw,78px);line-height:1.02;letter-spacing:-.035em}
      .tpe-auth-story p{font-size:10px;letter-spacing:.16em;line-height:2;color:#fff9f0}
      @media(max-width:680px){.tpe-auth-visual{display:none!important}.tpe-auth-brand{font-size:14px;letter-spacing:.13em}.tpe-auth-brand small{font-size:7px}.tpe-auth-story h2{font-size:34px}.tpe-auth-story p{display:none!important}}
      @media(max-width:680px){
        .wood-auth-page{
          display:flex;
          flex-direction:column;
          min-height:100svh;
          background:#fbf8f2;
        }

        /* Hide the large editorial jewellery image on mobile
           for both Sign In and Sign Up pages. Desktop is unchanged. */
        .wood-auth-page .wood-auth-visual,
        .wood-auth-page .tpe-auth-visual{
          display:none!important;
        }

        .wood-auth-page .wood-auth-panel{
          flex:1;
          min-height:100svh;
          box-sizing:border-box;
          padding:24px 16px 32px;
          align-items:center;
          justify-content:center;
        }

        .wood-auth-page .wood-auth-inner{
          width:100%;
          max-width:520px;
        }
      }
    `

    const authVisual = (
      <div className="wood-auth-visual tpe-auth-visual">
        <NoorikaImage
          className="wood-auth-visual-image-shell"
          imageClassName="wood-auth-visual-image"
          src="/noorika-auth-editorial.png"
          alt="Elegant Noorika gold jewellery collection styled on warm ivory stone"
          loading="eager"
        />
        <span className="tpe-auth-image-wash" aria-hidden="true" />
      </div>
    )

if (path === '/account') {

    // ----------------------------------------------------------
    // ADMIN GUARD
    // ----------------------------------------------------------
    // Admin accounts must never see the customer account page
    // or its My Orders section.
    if (user?.role === 'admin') {
      return <Navigate to="/admin" replace />
    }

    if (user) {
      return (
        <SimplePage
          eyebrow="Your Noorika account"
          title={`Welcome, ${user.name || 'Customer'}.`}
          showNewsletter={false}
        >
          <p className="lead">
            Your account is verified and ready for checkout.
          </p>

          {user.email && (
            <p>
              <strong>Email:</strong> {user.email}
            </p>
          )}

          {user.addresses?.[0] && (
            <p>
              <strong>Saved address:</strong>{' '}
              {user.addresses[0].line1},{' '}
              {user.addresses[0].city},{' '}
              {user.addresses[0].state} -{' '}
              {user.addresses[0].postalCode}
            </p>
          )}

          <style>{`
            .xaaj-account-actions {
              display: flex;
              align-items: center;
              gap: 12px;
              flex-wrap: wrap;
              margin-top: 24px;
            }

            .xaaj-account-action {
              min-height: 46px;
              padding: 0 19px !important;
              border-radius: 999px !important;
              border: 1px solid rgba(41,40,37,.14) !important;
              box-shadow: 0 6px 18px rgba(41,40,37,.06);
              transition: transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease;
            }

            .xaaj-account-action:hover {
              transform: translateY(-1px);
              box-shadow: 0 10px 24px rgba(41,40,37,.10);
            }

            .xaaj-account-action-light {
              background: #fff !important;
            }

            .xaaj-account-action-danger {
              color: #b42318 !important;
              border-color: rgba(180,35,24,.20) !important;
              background: #fff !important;
            }

            .xaaj-account-action-danger:hover {
              color: #fff !important;
              background: #b42318 !important;
              border-color: #b42318 !important;
            }

            .xaaj-orders-heading {
              display: flex;
              align-items: flex-end;
              justify-content: space-between;
              gap: 20px;
              flex-wrap: wrap;
            }

            .xaaj-orders-heading h2 { margin-bottom: 0; }

            .xaaj-orders-count {
              display: inline-flex;
              align-items: center;
              min-height: 30px;
              padding: 0 11px;
              border-radius: 999px;
              background: rgba(41,40,37,.055);
              border: 1px solid rgba(41,40,37,.08);
              font-size: 11px;
              font-weight: 700;
              letter-spacing: .06em;
              text-transform: uppercase;
            }

            @media (max-width: 640px) {
              .xaaj-account-actions {
                display: grid;
                grid-template-columns: 1fr;
              }

              .xaaj-account-action {
                width: 100%;
                justify-content: center;
              }
            }
          `}</style>

          <div className="xaaj-account-actions">
            <Button to="/checkout" className="xaaj-account-action">
              Continue to checkout
            </Button>

            <button
              type="button"
              className="button button-light xaaj-account-action xaaj-account-action-light"
              onClick={() => {
                document.getElementById('xaaj-orders-section')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start'
                })
              }}
            >
              My Orders
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              className="button button-light xaaj-account-action xaaj-account-action-danger"
              onClick={async () => {
                await logout()
                navigate('/account')
              }}
            >
              Logout
            </button>
          </div>

          <div
            id="xaaj-orders-section"
            style={{
              marginTop: '40px',
              paddingTop: '28px',
              borderTop: '1px solid rgba(0,0,0,.12)',
              scrollMarginTop: '110px'
            }}
          >
            <span className="eyebrow">
              Order history
            </span>

            <div className="xaaj-orders-heading">
              <h2 style={{ marginTop: '8px' }}>
                My Orders
              </h2>
              <span className="xaaj-orders-count">
                {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
              </span>
            </div>

            {ordersLoading && (
              <p>Loading your orders...</p>
            )}

            {ordersError && (
              <p style={{ color: '#b42318' }}>
                {ordersError}
              </p>
            )}

            {!ordersLoading &&
              !ordersError &&
              orders.length === 0 && (
                <p>
                  You haven't placed any orders yet.
                </p>
              )}

            {!ordersLoading &&
              orders.length > 0 && (
                <>
                  <style>{`
                    .xaaj-account-actions {
                      display: flex;
                      align-items: center;
                      gap: 12px;
                      flex-wrap: wrap;
                      margin-top: 24px;
                    }

                    .xaaj-account-action {
                      min-height: 46px;
                      padding: 0 19px;
                      border-radius: 999px !important;
                      border: 1px solid rgba(41,40,37,.14);
                      box-shadow: 0 6px 18px rgba(41,40,37,.06);
                      transition: transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease;
                    }

                    .xaaj-account-action:hover {
                      transform: translateY(-1px);
                      box-shadow: 0 10px 24px rgba(41,40,37,.10);
                    }

                    .xaaj-account-action-light {
                      background: #fff;
                    }

                    .xaaj-account-action-danger {
                      color: #b42318;
                      border-color: rgba(180,35,24,.20);
                      background: #fff;
                    }

                    .xaaj-account-action-danger:hover {
                      color: #fff;
                      background: #b42318;
                      border-color: #b42318;
                    }

                    .xaaj-orders-heading {
                      display: flex;
                      align-items: flex-end;
                      justify-content: space-between;
                      gap: 20px;
                      flex-wrap: wrap;
                    }

                    .xaaj-orders-heading h2 {
                      margin-bottom: 0;
                    }

                    .xaaj-orders-count {
                      display: inline-flex;
                      align-items: center;
                      min-height: 30px;
                      padding: 0 11px;
                      border-radius: 999px;
                      background: rgba(41,40,37,.055);
                      border: 1px solid rgba(41,40,37,.08);
                      font-size: 11px;
                      font-weight: 700;
                      letter-spacing: .06em;
                      text-transform: uppercase;
                    }

                    .xaaj-orders-grid {
                      display: grid;
                      grid-template-columns: 1fr;
                      gap: 20px;
                      margin-top: 22px;
                    }

                    .xaaj-order-card {
                      position: relative;
                      overflow: hidden;
                      padding: 24px;
                      border: 1px solid rgba(41,40,37,.10);
                      border-radius: 20px;
                      background: linear-gradient(145deg, #ffffff 0%, #faf9f6 100%);
                      box-shadow: 0 12px 35px rgba(41,40,37,.07);
                      transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
                    }

                    .xaaj-order-card:hover {
                      transform: translateY(-2px);
                      border-color: rgba(41,40,37,.16);
                      box-shadow: 0 18px 45px rgba(41,40,37,.10);
                    }

                    .xaaj-order-card::before {
                      content: '';
                      position: absolute;
                      inset: 0 0 auto 0;
                      height: 3px;
                      background: currentColor;
                      opacity: .12;
                    }

                    .xaaj-order-top {
                      display: flex;
                      align-items: flex-start;
                      justify-content: space-between;
                      gap: 18px;
                      padding-bottom: 18px;
                      border-bottom: 1px solid rgba(0,0,0,.07);
                    }

                    .xaaj-order-number {
                      margin: 0;
                      font-size: 14px;
                      letter-spacing: .07em;
                      text-transform: uppercase;
                    }

                    .xaaj-order-total {
                      margin: 0;
                      font-size: 19px;
                      letter-spacing: -.02em;
                      white-space: nowrap;
                    }

                    .xaaj-order-meta {
                      display: grid;
                      grid-template-columns: repeat(3, minmax(0, 1fr));
                      gap: 10px;
                      margin-top: 18px;
                    }

                    .xaaj-order-meta-item {
                      min-width: 0;
                      padding: 13px 14px;
                      border: 1px solid rgba(0,0,0,.065);
                      border-radius: 14px;
                      background: rgba(255,255,255,.68);
                    }

                    .xaaj-order-meta-label {
                      display: block;
                      margin-bottom: 5px;
                      font-size: 10px;
                      letter-spacing: .10em;
                      text-transform: uppercase;
                      opacity: .55;
                    }

                    .xaaj-order-meta-value {
                      font-size: 13px;
                      font-weight: 600;
                      text-transform: capitalize;
                    }

                    .xaaj-order-products {
                      display: grid;
                      gap: 10px;
                      margin-top: 18px;
                    }
                    .xaaj-order-products-heading {
                      display: flex; align-items: center; justify-content: space-between;
                      gap: 12px; color: #766b60; font-size: 10px; font-weight: 700;
                      letter-spacing: .13em; text-transform: uppercase;
                    }
                    .xaaj-order-product {
                      display: flex; align-items: center; gap: 14px; min-width: 0;
                      padding: 12px; border: 1px solid #eee7de; border-radius: 14px;
                      background: #fffdfa;
                    }
                    .xaaj-order-product-image, .xaaj-order-product-placeholder {
                      width: 76px; height: 82px; flex: 0 0 76px; border-radius: 10px;
                      object-fit: cover; background: #f1ece5;
                    }
                    .xaaj-order-product-placeholder {
                      display: grid; place-items: center; color: #9a8268;
                      font: 10px Georgia, serif; letter-spacing: .1em;
                    }
                    .xaaj-order-product-info { flex: 1; min-width: 0; }
                    .xaaj-order-product-info strong {
                      display: block; overflow: hidden; color: #2d251f;
                      font: 400 16px/1.35 Georgia, serif; text-overflow: ellipsis;
                    }
                    .xaaj-order-product-info small {
                      display: block; margin-top: 5px; color: #82766b; font-size: 11px;
                    }
                    .xaaj-order-product-price {
                      flex: 0 0 auto; color: #30271f; font-size: 13px;
                      font-weight: 700; white-space: nowrap;
                    }
                    .xaaj-order-summary {
                      margin-top: 18px;
                      padding: 16px 17px;
                      border-radius: 15px;
                      background: rgba(41,40,37,.035);
                    }

                    .xaaj-order-summary-row {
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      gap: 15px;
                      padding: 6px 0;
                      font-size: 13px;
                    }

                    .xaaj-order-summary-row.total {
                      margin-top: 7px;
                      padding-top: 12px;
                      border-top: 1px solid rgba(0,0,0,.09);
                      font-size: 15px;
                    }

                    .xaaj-free-shipping {
                      font-weight: 700;
                    }

                    .xaaj-order-tracking {
                      display: flex;
                      align-items: center;
                      gap: 10px;
                      margin-top: 16px;
                      padding: 12px 14px;
                      border: 1px solid rgba(0,0,0,.07);
                      border-radius: 14px;
                      font-size: 12px;
                    }

                    .xaaj-order-actions {
                      display: flex;
                      align-items: center;
                      gap: 10px;
                      flex-wrap: wrap;
                      margin-top: 18px;
                    }

                    .xaaj-cancel-button {
                      min-height: 44px;
                      padding: 0 18px;
                      border: 1px solid rgba(180,35,24,.28);
                      border-radius: 999px;
                      background: #fff;
                      color: #b42318;
                      font: inherit;
                      font-size: 12px;
                      font-weight: 700;
                      letter-spacing: .02em;
                      cursor: pointer;
                      transition: all .2s ease;
                    }

                    .xaaj-cancel-button:hover:not(:disabled) {
                      background: #b42318;
                      color: #fff;
                      border-color: #b42318;
                      transform: translateY(-1px);
                    }

                    .xaaj-cancel-button:disabled {
                      cursor: wait;
                      opacity: .55;
                    }

                    .xaaj-cancel-help {
                      margin: 0;
                      padding: 13px 15px;
                      border: 1px solid rgba(0,0,0,.07);
                      border-radius: 14px;
                      background: rgba(0,0,0,.025);
                      font-size: 12px;
                      line-height: 1.55;
                    }

                    .xaaj-cancel-help strong {
                      display: block;
                      margin-bottom: 3px;
                      font-size: 12px;
                    }

                    .xaaj-cancel-help a {
                      color: inherit;
                      font-weight: 600;
                    }

                    .xaaj-feedback-list {
                      display: grid;
                      gap: 10px;
                      width: 100%;
                      margin-top: 4px;
                      padding-top: 4px;
                    }

                    .xaaj-feedback-item {
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      gap: 14px;
                      padding: 12px 13px;
                      border: 1px solid rgba(41,40,37,.08);
                      border-radius: 15px;
                      background: rgba(255,255,255,.72);
                    }

                    .xaaj-feedback-product {
                      display: flex;
                      align-items: center;
                      gap: 11px;
                      min-width: 0;
                    }

                    .xaaj-feedback-product img,
                    .xaaj-feedback-placeholder {
                      width: 46px;
                      height: 46px;
                      flex: 0 0 46px;
                      border-radius: 10px;
                      object-fit: cover;
                      background: #f0ece5;
                    }

                    .xaaj-feedback-placeholder {
                      display: grid;
                      place-items: center;
                      font-size: 9px;
                      letter-spacing: .12em;
                      color: #77736b;
                    }

                    .xaaj-feedback-product strong {
                      display: block;
                      max-width: 280px;
                      overflow: hidden;
                      text-overflow: ellipsis;
                      white-space: nowrap;
                      font-size: 13px;
                    }

                    .xaaj-feedback-product small {
                      display: block;
                      margin-top: 3px;
                      color: #77736b;
                      font-size: 11px;
                    }

                    .xaaj-feedback-button {
                      display: inline-flex;
                      align-items: center;
                      justify-content: center;
                      gap: 7px;
                      min-height: 38px;
                      padding: 0 14px;
                      border: 1px solid rgba(41,40,37,.18);
                      border-radius: 999px;
                      background: #292824;
                      color: #fff;
                      font: inherit;
                      font-size: 11px;
                      font-weight: 700;
                      cursor: pointer;
                      white-space: nowrap;
                    }

                    .xaaj-reviewed-badge {
                      display: inline-flex;
                      align-items: center;
                      gap: 6px;
                      min-height: 36px;
                      padding: 0 12px;
                      border: 1px solid rgba(61,105,77,.18);
                      border-radius: 999px;
                      background: rgba(61,105,77,.07);
                      color: #3d694d;
                      font-size: 11px;
                      font-weight: 700;
                      white-space: nowrap;
                    }

                    @media (max-width: 640px) {
                      .xaaj-order-card {
                        padding: 18px;
                        border-radius: 17px;
                      }

                      .xaaj-order-top {
                        gap: 10px;
                      }

                      .xaaj-order-total {
                        font-size: 17px;
                      }

                      .xaaj-order-meta {
                        grid-template-columns: 1fr 1fr;
                      }

                      .xaaj-order-meta-item:last-child {
                        grid-column: 1 / -1;
                      }
                    }
                  `}</style>

                  <div className="xaaj-orders-grid">
                    {orders.map(order => {
                      const orderId = order._id || order.id
                      const subtotal = Number(order.subtotal || 0)
                      const shippingFee =
                        order.shippingFee !== undefined &&
                        order.shippingFee !== null
                          ? Number(order.shippingFee)
                          : subtotal >= 1000
                            ? 0
                            : 99
                      const total = Number(
                        order.total ?? subtotal + shippingFee - Number(order.discount || 0)
                      )
                      const status = String(order.status || 'pending')
                      const statusLabel = status.replaceAll('_', ' ')
                      const paymentLabel = String(
                        order.paymentStatus || 'pending'
                      ).replaceAll('_', ' ')

                      return (
                        <article
                          key={orderId}
                          className="xaaj-order-card"
                        >
                          <div className="xaaj-order-top">
                            <div>
                              <p className="xaaj-order-number">
                                Order #{String(orderId || '').slice(-8).toUpperCase()}
                              </p>
                              <small style={{ opacity: .58 }}>
                                {order.createdAt
                                  ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric'
                                    })
                                  : ''}
                              </small>
                            </div>

                            <strong className="xaaj-order-total">
                              {money(total)}
                            </strong>
                          </div>

                          <div className="xaaj-order-meta">
                            <div className="xaaj-order-meta-item">
                              <span className="xaaj-order-meta-label">Status</span>
                              <span className="xaaj-order-meta-value">
                                {statusLabel}
                              </span>
                            </div>

                            <div className="xaaj-order-meta-item">
                              <span className="xaaj-order-meta-label">Payment</span>
                              <span className="xaaj-order-meta-value">
                                {paymentLabel}
                              </span>
                            </div>

                            <div className="xaaj-order-meta-item">
                              <span className="xaaj-order-meta-label">Items</span>
                              <span className="xaaj-order-meta-value">
                                {order.items?.length || 0} item(s)
                              </span>
                            </div>
                          </div>

                          <div className="xaaj-order-products">
                            <div className="xaaj-order-products-heading">
                              <span>Items in this order</span>
                              <span>{Array.isArray(order.items) ? order.items.length : 0} product{Array.isArray(order.items) && order.items.length === 1 ? '' : 's'}</span>
                            </div>
                            {Array.isArray(order.items) && order.items.map((item, itemIndex) => {
                              const quantity = Math.max(1, Number(item.quantity) || 1)
                              const unitPrice = Number(item.price ?? item.unitPrice ?? item.productPrice ?? 0)
                              const itemTotal = unitPrice * quantity
                              const itemImage = normalizeNoorikaImageSource(item.image || item.images?.[0] || item.productImage)
                              return (
                                <div className="xaaj-order-product" key={`${orderId}-product-${item.product || itemIndex}`}>
                                  {itemImage ? (
                                    <img className="xaaj-order-product-image" src={optimizeImageUrl(itemImage, 300)} alt={item.name || 'Ordered jewellery'} loading="lazy" decoding="async" />
                                  ) : (
                                    <div className="xaaj-order-product-placeholder">NOORIKA</div>
                                  )}
                                  <div className="xaaj-order-product-info">
                                    <strong>{item.name || item.productName || 'Jewellery product'}</strong>
                                    <small>Quantity: {quantity}{item.sku ? ` · SKU: ${item.sku}` : ''}</small>
                                  </div>
                                  <strong className="xaaj-order-product-price">
                                    {unitPrice > 0 ? money(itemTotal) : 'Price unavailable'}
                                  </strong>
                                </div>
                              )
                            })}
                            {(!Array.isArray(order.items) || order.items.length === 0) && (
                              <p style={{ margin: 0, color: '#82766b', fontSize: '12px' }}>Product details are not available for this order.</p>
                            )}
                          </div>

                          <div className="xaaj-order-summary">
                            <div className="xaaj-order-summary-row">
                              <span>Subtotal</span>
                              <strong>{money(subtotal)}</strong>
                            </div>

                            <div className="xaaj-order-summary-row">
                              <span>Shipping</span>
                              <strong className={shippingFee === 0 ? 'xaaj-free-shipping' : ''}>
                                {shippingFee === 0 ? 'FREE' : money(shippingFee)}
                              </strong>
                            </div>

                            {Number(order.discount || 0) > 0 && (
                              <div className="xaaj-order-summary-row">
                                <span>Discount</span>
                                <strong>-{money(order.discount)}</strong>
                              </div>
                            )}

                            <div className="xaaj-order-summary-row total">
                              <strong>Total paid / payable</strong>
                              <strong>{money(total)}</strong>
                            </div>
                          </div>

                          {order.trackingNumber && (
                            <div className="xaaj-order-tracking">
                              <Package size={16} strokeWidth={1.5} />
                              <span>
                                Tracking: <strong>{order.trackingNumber}</strong>
                                {order.courierName ? ` · ${order.courierName}` : ''}
                              </span>
                            </div>
                          )}

                          <div className="xaaj-order-actions">
                            {status === 'pending' && (
                              <button
                                type="button"
                                className="xaaj-cancel-button"
                                onClick={() => handleCancelOrder(order)}
                                disabled={cancellingOrderId === orderId}
                              >
                                {cancellingOrderId === orderId
                                  ? 'Cancelling...'
                                  : 'Cancel Order'}
                              </button>
                            )}

                            {status !== 'pending' && status !== 'cancelled' && (
                              <p className="xaaj-cancel-help">
                                <strong>Cancellation unavailable online</strong>
                                This order has moved beyond the pending stage. Please contact Customer Care for assistance.<br />
                                <a href="mailto:hello@noorikajewels.com">hello@noorikajewels.com</a>
                                {' · '}
                                <a href="tel:+919899446117">+91 9899446117</a>
                              </p>
                            )}

                            {status === 'delivered' && Array.isArray(order.items) && (
                              <div className="xaaj-feedback-list">
                                {order.items.map((item, itemIndex) => (
                                  <div className="xaaj-feedback-item" key={`${orderId}-${item.product || itemIndex}`}>
                                    <div className="xaaj-feedback-product">
                                      {item.image ? (
                                        <img src={item.image} alt={item.name || 'Product'} />
                                      ) : (
                                        <div className="xaaj-feedback-placeholder">Noorika</div>
                                      )}
                                      <div>
                                        <strong>{item.name || 'Product'}</strong>
                                        <small>Qty: {item.quantity || 1}</small>
                                      </div>
                                    </div>

                                    {item.reviewSubmitted ? (
                                      <span className="xaaj-reviewed-badge">
                                        <Check size={14} />
                                        Reviewed
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        className="xaaj-feedback-button"
                                        onClick={() => openReviewForm(order, item)}
                                      >
                                        <Star size={14} />
                                        Give Feedback
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </>
              )}
          </div>

          {reviewingItem && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="xaaj-review-title"
              onClick={event => {
                if (event.target === event.currentTarget) closeReviewForm()
              }}
              style={{
                position: 'fixed', inset: 0, zIndex: 99999, display: 'flex',
                alignItems: 'center', justifyContent: 'center', padding: '20px',
                background: 'rgba(35,32,28,.48)', backdropFilter: 'blur(8px)'
              }}
            >
              <div style={{
                position: 'relative', width: 'min(100%, 480px)', padding: '30px',
                border: '1px solid #e8e0d5', borderRadius: '24px',
                background: '#fffdf9', boxShadow: '0 30px 80px rgba(41,40,37,.22)'
              }}>
                <button
                  type="button" onClick={closeReviewForm} disabled={reviewLoading}
                  aria-label="Close review"
                  style={{
                    position: 'absolute', top: '15px', right: '15px', width: '35px', height: '35px',
                    display: 'grid', placeItems: 'center', border: '1px solid #e5ddd2',
                    borderRadius: '50%', background: '#fff', color: '#292824', cursor: 'pointer'
                  }}
                >
                  <X size={16} strokeWidth={1.5} />
                </button>

                <span className="eyebrow">Your experience</span>
                <h2 id="xaaj-review-title" style={{
                  margin: '9px 45px 8px 0', fontFamily: 'Georgia, "Times New Roman", serif',
                  fontSize: '30px', lineHeight: 1.2, fontWeight: 400
                }}>
                  How did you like it?
                </h2>
                <p style={{ margin: '0 0 20px', color: '#706d67', fontSize: '14px' }}>
                  {reviewingItem.productName}
                </p>

                <form onSubmit={handleSubmitReview}>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', margin: '8px 0 18px' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star} type="button" onClick={() => setReviewRating(star)}
                        aria-label={`${star} star${star > 1 ? 's' : ''}`}
                        style={{
                          width: '42px', height: '42px', border: 0, background: 'transparent',
                          color: star <= reviewRating ? '#b84d32' : '#c9c1b7',
                          cursor: 'pointer', fontSize: '29px', lineHeight: 1
                        }}
                      >★</button>
                    ))}
                  </div>

                  <p style={{ minHeight: '20px', margin: '-5px 0 16px', textAlign: 'center', fontSize: '12px', color: '#77736b' }}>
                    {reviewRating ? `${reviewRating} out of 5` : 'Select your rating'}
                  </p>

                  <textarea
                    value={reviewComment}
                    onChange={event => setReviewComment(event.target.value)}
                    maxLength={1000} rows={5}
                    placeholder="Tell us a little about your experience (optional)"
                    disabled={reviewLoading}
                    style={{
                      width: '100%', boxSizing: 'border-box', padding: '14px 15px',
                      border: '1px solid #ddd4c8', borderRadius: '14px', background: '#fff',
                      color: '#292824', outline: 'none', resize: 'vertical', font: 'inherit', lineHeight: 1.6
                    }}
                  />

                  {reviewError && <p style={{ margin: '12px 0 0', color: '#b42318', fontSize: '13px' }}>{reviewError}</p>}
                  {reviewMessage && <p style={{ margin: '12px 0 0', color: '#3d694d', fontSize: '13px' }}>{reviewMessage}</p>}

                  <button type="submit" className="button" disabled={reviewLoading} style={{ width: '100%', marginTop: '18px', justifyContent: 'center' }}>
                    {reviewLoading ? 'Submitting...' : 'Submit review'}
                    {!reviewLoading && <ArrowRight size={15} />}
                  </button>
                </form>
              </div>
            </div>
          )}
        </SimplePage>
      )
    }

    return (
        <>
          <style>{authStyles}</style>
          <main className="wood-auth-page">
            {authVisual}
            <section className="wood-auth-panel">
              <div className="wood-auth-inner">
                <div className="wood-auth-back">
                  <Link to="/">← Back to store</Link>
                </div>
                <div className="wood-auth-mark">
                  <strong>NOORIKA</strong>
                  <span>TIMELESS ELEGANCE</span>
                  <div className="wood-auth-rule" />
                </div>
                <h1 className="wood-auth-heading">Welcome back.</h1>
                <p className="wood-auth-intro">Sign in to save your favourite jewellery, follow your orders, and discover pieces you will love.</p>
                <form className="wood-auth-form" onSubmit={handleLogin}>
                  <div className="wood-auth-field">
                    <label htmlFor="wood-login-email">Email address</label>
                    <input id="wood-login-email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" type="email" autoComplete="email" required />
                  </div>
                  <div className="wood-auth-field">
                    <label htmlFor="wood-login-password">Password</label>
                    <input id="wood-login-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" type="password" autoComplete="current-password" required />
                  </div>
                  {error && <p className="wood-auth-error" role="alert">{error}</p>}
                  <button type="submit" className="wood-auth-submit" disabled={loading}>
                    {loading ? 'Signing in…' : 'Sign in to your account'} {!loading && <ArrowRight size={15} />}
                  </button>
                </form>
                <div className="wood-auth-links">
                  <Link to="/forgot-password">Forgot password?</Link>
                  <span>Private & secure checkout</span>
                </div>
                <p className="wood-auth-bottom">New to Noorika Jewels? <Link to="/register">Create an account</Link></p>
                <p className="wood-auth-legal">Your details are protected. By continuing, you agree to our Terms of Service and Privacy Policy.</p>
              </div>
            </section>
          </main>
        </>
      )
    }

  if (path === '/register') {
    return (
      <>
        <style>{authStyles}</style>
        <main className="wood-auth-page">
          {authVisual}
          <section className="wood-auth-panel">
            <div className="wood-auth-inner">
              <div className="wood-auth-back">
                <Link to="/account">← Back to sign in</Link>
              </div>
              <div className="wood-auth-mark">
                <strong>NOORIKA</strong>
                <span>TIMELESS ELEGANCE</span>
                <div className="wood-auth-rule" />
              </div>
              <h1 className="wood-auth-heading">Make yourself at home.</h1>
              <p className="wood-auth-intro">Create your account to save your favourite jewellery, discover new collections, and track your orders with ease.</p>
              <form className="wood-auth-form" onSubmit={handleRegister}>
                <div className="wood-auth-fields-two wood-auth-register-top">
                  <div className="wood-auth-field">
                    <label htmlFor="wood-register-name">Full name</label>
                    <input id="wood-register-name" value={registerName} onChange={e => setRegisterName(e.target.value)} placeholder="Your full name" autoComplete="name" required />
                  </div>
                  <div className="wood-auth-field">
                    <label htmlFor="wood-register-phone">Phone number</label>
                    <div className="wood-auth-phone-row">
                      <select
                        id="wood-register-country-code"
                        value={registerCountryCode}
                        onChange={e => setRegisterCountryCode(e.target.value)}
                        aria-label="Country calling code"
                        autoComplete="tel-country-code"
                        required
                      >
                        <option value="+91">🇮🇳 India (+91)</option>
                        <option value="+1">🇺🇸 US (+1)</option>
                        <option value="+1-CA">🇨🇦 Canada (+1)</option>
                        <option value="+44">🇬🇧 UK (+44)</option>
                        <option value="+61">🇦🇺 Australia (+61)</option>
                        <option value="+64">🇳🇿 NZ (+64)</option>
                        <option value="+353">🇮🇪 Ireland (+353)</option>
                      </select>
                      <input
                        id="wood-register-phone"
                        value={registerPhone}
                        onChange={e => setRegisterPhone(e.target.value.replace(/\D/g, '').slice(0, 15))}
                        placeholder="98765 43210"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="wood-auth-field">
                  <label htmlFor="wood-register-email">Email address</label>
                  <input id="wood-register-email" value={registerEmail} onChange={e => setRegisterEmail(e.target.value)} placeholder="you@example.com" type="email" autoComplete="email" required />
                </div>
                <div className="wood-auth-field">
                  <label htmlFor="wood-register-password">Create password</label>
                  <input id="wood-register-password" value={registerPassword} onChange={e => setRegisterPassword(e.target.value)} placeholder="At least 8 characters" type="password" autoComplete="new-password" minLength={8} required />
                </div>
                <div className="wood-auth-field">
                  <label htmlFor="wood-register-address">Street address</label>
                  <input id="wood-register-address" value={registerAddress} onChange={e => setRegisterAddress(e.target.value)} placeholder="Street and house number" autoComplete="street-address" required />
                </div>
                <div className="wood-auth-fields-two">
                  <div className="wood-auth-field">
                    <label htmlFor="wood-register-city">City</label>
                    <input id="wood-register-city" value={registerCity} onChange={e => setRegisterCity(e.target.value)} placeholder="City" autoComplete="address-level2" required />
                  </div>
                  <div className="wood-auth-field">
                    <label htmlFor="wood-register-state">State</label>
                    <input id="wood-register-state" value={registerState} onChange={e => setRegisterState(e.target.value)} placeholder="State" autoComplete="address-level1" required />
                  </div>
                </div>
                <div className="wood-auth-field">
                  <label htmlFor="wood-register-pin">ZIP code</label>
                  <input id="wood-register-pin" value={registerPin} onChange={e => setRegisterPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="ZIP code" inputMode="numeric" autoComplete="postal-code" maxLength={6} required />
                </div>
                {registerError && <p className="wood-auth-error" role="alert">{registerError}</p>}
                <button type="submit" className="wood-auth-submit" disabled={registerLoading}>
                  {registerLoading ? 'Creating account…' : 'Create your account'} {!registerLoading && <ArrowRight size={15} />}
                </button>
              </form>
              <p className="wood-auth-legal">We’ll send a one-time verification code to your email.</p>
              <p className="wood-auth-bottom">Already have an account? <Link to="/account">Sign in</Link></p>
            </div>
          </section>
        </main>
      </>
    )
  }


  // ==========================================================
  // SHIPPING POLICY — PREMIUM ACCORDION
  // ==========================================================

  if (path === '/shipping') {
    const sections = [
      {
        title: 'How long does delivery take?',
        content: (
          <>
            <p>Because every Noorika piece is handmade, hand-glazed and individually quality-checked, please allow a short window to prepare your order with care before it ships.</p>
            <ul>
              <li><strong>In-stock items:</strong> Dispatched within 2–4 business days of order confirmation and payment realisation.</li>
              <li><strong>Made-to-order / pre-order collections:</strong> Dispatch timelines are specified on the product page, typically 2–4 weeks.</li>
              <li><strong>Custom or personalised orders:</strong> Timelines are confirmed separately in writing and are non-cancellable once production has commenced.</li>
              <li>Orders are not processed, packed or dispatched on Sundays and gazetted national holidays.</li>
            </ul>
            <p>You will receive an order confirmation email/SMS immediately, and a dispatch confirmation with tracking details once your order leaves our facility.</p>
            <p><strong>Estimated delivery after dispatch:</strong> Metro cities 3–5 business days; Rest of India 5–8 business days; Remote / hilly / North-East regions 7–12 business days.</p>
          </>
        )
      },
      {
        title: 'What is the shipping charge?',
        content: (
          <>
            <p>All shipping charges, if any, are displayed transparently at checkout before payment and included in the total payable amount shown before order confirmation.</p>
            <ul>
              <li><strong>Above $100:</strong> Free shipping.</li>
              <li><strong>Below $99.99:</strong> Shipping charge calculated at checkout.</li>
              <li><strong>Express / Priority:</strong> Available at checkout for eligible pin codes and products; charges are dynamically calculated.</li>
            </ul>
            <p>Express or priority delivery may not be available for fragile, oversized or heavy items. Express timelines are estimates and can be affected by courier delays, weather, regional restrictions, strikes and other events beyond Noorika's reasonable control.</p>
          </>
        )
      },
      {
        title: 'Where do you deliver?',
        content: (
          <>
            <p>We currently ship to all serviceable pin codes across India through our logistics partners.</p>
            <p>International shipping is currently unavailable.</p>
          </>
        )
      },
      {
        title: 'How are fragile ceramics packed?',
        content: (
          <>
            <p>Every order is packed using multi-layer protective wrapping, corner reinforcement and cushioning material designed for breakage-resistant transit.</p>
            <ul>
              <li>Inspect the outer packaging at delivery and note visible damage to the delivery executive where possible.</li>
              <li>Record an unboxing video without pause/edit from the moment the sealed package is opened. This is strongly recommended for any damage-related claim.</li>
              <li>Retain the original packaging until you have inspected all items.</li>
            </ul>
          </>
        )
      },
      {
        title: 'How do I track my order?',
        content: (
          <p>Once dispatched, a tracking link will be shared via email/SMS/WhatsApp. You may also track your order by logging into your Noorika account or by contacting us with your order number.</p>
        )
      },
      {
        title: 'What if delivery fails or is delayed?',
        content: (
          <>
            <ul>
              <li>If delivery fails due to an incorrect/incomplete address or recipient unavailability, the courier partner will typically make up to 2–3 re-attempts before returning the shipment.</li>
              <li>Shipments returned as undeliverable through no fault of Noorika may be re-shipped at an additional delivery charge, or refunded after deducting original outbound and return shipping costs, at Noorika's discretion.</li>
              <li>Please ensure your shipping address, pin code and phone number are accurate at checkout.</li>
            </ul>
          </>
        )
      },
      {
        title: 'What if my order arrives damaged, broken or incomplete?',
        content: (
          <p>Please report transit damage, breakage or missing items within <strong>48 hours of delivery</strong> by writing to <strong>hello@noorikajewels.com</strong> with your order number and photographs/video of the damaged item and outer packaging. Full resolution details are set out in our Return & Refund Policy.</p>
        )
      },
      {
        title: 'When does risk in the product pass to me?',
        content: (
          <p>Title and risk in the goods, including risk of loss or damage, passes to the customer only upon delivery to the address provided at checkout, except where damage is reported and substantiated in accordance with the damaged-item process.</p>
        )
      },
      {
        title: 'How do I contact the Grievance Officer?',
        content: (
          <p><strong>Mr Ashish Chaudhary</strong><br />Email: grievance@xaaj.in<br />Phone: 989946117, Mon–Sat, 10:00 AM – 6:00 PM IST</p>
        )
      }
    ]

    return (
      <SimplePage
        policy
        eyebrow="Shipping Policy"
        title="Shipping made simple."
        intro="We carefully pack every Noorika order and deliver across India."
        effectiveDate="12/09/2026"
      >
        <PolicyAccordion sections={sections} />
      </SimplePage>
    )
  }

  // ==========================================================
  // RETURN & REFUND POLICY — PREMIUM ACCORDION
  // ==========================================================

  if (path === '/returns') {
    const sections = [
      {
        title: 'When is my order eligible for a return or replacement?',
        content: (
          <>
            <p>You may request a return, replacement or refund when:</p>
            <ul>
              <li>The product arrives broken, cracked or chipped due to shipping/handling.</li>
              <li>The wrong item is delivered, including wrong design, size, quantity or colour.</li>
              <li>Part of a set, such as a dinner set, is missing from the package.</li>
            </ul>
          </>
        )
      },
      {
        title: 'How quickly do I need to report a problem?',
        content: (
          <>
            <p>Damage, wrong-item and missing-item claims must be reported <strong>within 48 hours of delivery</strong>.</p>
            <p>Email <strong>hello@noorikajewels.com</strong> or WhatsApp <strong>+91-9899446117</strong> with your order number.</p>
            <p>Please provide clear photos of the damaged/defective item, shipping label and outer packaging. An unboxing video is preferred. Resolution is communicated within 5–7 business days of receiving complete evidence.</p>
            <p>Claims after 48 hours, or without adequate photographic/video evidence, may not be eligible except where the issue is a latent manufacturing defect covered by the policy.</p>
          </>
        )
      },
      {
        title: 'Which items are not eligible for return?',
        content: (
          <ul>
            <li>Products that have been used, washed, or show signs of handling beyond inspection.</li>
            <li>Clearance/final-sale products marked "non-returnable" on the product page.</li>
            <li>Customised, personalised or made-to-order pieces.</li>
            <li>Minor glaze, texture, hand-painted pattern or size variations inherent to handmade ceramics.</li>
            <li>Products without original packaging, tags or accompanying documentation, where applicable.</li>
            <li>Change-of-mind returns on made-to-order or bespoke items once production has commenced.</li>
          </ul>
        )
      },
      {
        title: 'Do you offer change-of-mind returns?',
        content: (
          <p>For ready-to-ship, unused products in original condition and packaging, Noorika <strong>[offers / does not offer]</strong> change-of-mind returns within <strong>[7]</strong> days of delivery. Where offered, return shipping costs are borne by the customer, and the item will be inspected before a refund or store credit is issued. Qualifying items should be stated clearly on the product page.</p>
        )
      },
      {
        title: 'Are handmade variations considered defects?',
        content: (
          <p>Noorika products are handmade using traditional techniques. Minor irregularities in shape, glaze pooling, colour depth, surface texture or size are intentional characteristics of handcrafted ceramics and are not treated as manufacturing defects.</p>
        )
      },
      {
        title: 'How and when will I receive my refund?',
        content: (
          <>
            <ul>
              <li>Refunds are processed to the original payment method used at checkout, or as store credit where opted by the customer.</li>
              <li>Once a return is approved and, where applicable, the item is received and inspected, refunds are initiated within 7 business days.</li>
              <li>After initiation, funds typically reflect in 10–15 business days depending on the bank or card issuer.</li>
              <li>COD orders are refunded via bank transfer/UPI to an account provided by the customer, or as store credit.</li>
            </ul>
          </>
        )
      },
      {
        title: 'Can I get a replacement instead of a refund?',
        content: (
          <p>For damaged, defective or wrongly delivered items, Noorika may, at the customer's choice and subject to stock availability, offer a free replacement instead of a refund. If the item is out of stock, a full refund or store credit valid for 12 months will be offered.</p>
        )
      },
      {
        title: 'Who pays for return shipping?',
        content: (
          <ul>
            <li>For approved damage/defect/wrong-item claims, Noorika will arrange a free reverse pickup where serviceable.</li>
            <li>Where reverse pickup is unavailable in your pin code, Noorika will reimburse reasonable actual courier charges for self-shipping.</li>
            <li>For permitted change-of-mind returns, return shipping is borne by the customer unless stated otherwise.</li>
          </ul>
        )
      },
      {
        title: 'How do I request a return?',
        content: (
          <>
            <p>Email <strong>hello@noorikajewels.com</strong> or use the 'Returns' section of your account with your order number, reason for return and supporting photos/video.</p>
            <p>Our team will review and respond with a resolution or request for further information within 2 business days. Once approved, we will share pickup/drop-off instructions.</p>
          </>
        )
      },
      {
        title: 'How do I contact the Grievance Officer?',
        content: (
          <p><strong>Ashish Chaudhary</strong><br />Email: grievance@xaaj.in<br />Phone: +91-9899446117, Mon–Fri, 10:00 AM – 5:00 PM IST</p>
        )
      }
    ]

    return (
      <SimplePage
        policy
        eyebrow="Return & Refund Policy"
        title="Returns made simple."
        intro="If something isn't right with your Noorika order, here's exactly what to do."
        effectiveDate="12/09/2026"
      >
        <PolicyAccordion sections={sections} />
      </SimplePage>
    )
  }

  // ==========================================================
  // CANCELLATION POLICY — PREMIUM ACCORDION
  // ==========================================================

  if (path === '/cancellation') {
    const sections = [
      {
        title: 'Can I cancel my order before dispatch?',
        content: (
          <>
            <p>Ready-to-ship items may be cancelled free of charge any time before the order status changes to <strong>"Dispatched"</strong>.</p>
            <p>Write to <strong>hello@noorikajewels.com</strong> or use the "Cancel Order" option in your account where available.</p>
            <p>100% of the amount paid, including shipping charges if any, will be refunded to the original payment method within 10–15 business days.</p>
          </>
        )
      },
      {
        title: 'Can I cancel after my order has been dispatched?',
        content: (
          <p>Once an order has been dispatched, it cannot be cancelled. You may refuse delivery or initiate a return after delivery in accordance with the Return & Refund Policy, where eligible. For prepaid orders refused after dispatch, the refund will be processed after deducting actual outbound and return shipping costs.</p>
        )
      },
      {
        title: 'When can Noorika cancel an order?',
        content: (
          <>
            <p>Noorika may cancel an order, in whole or in part, with a full refund of the amount paid for the cancelled portion when:</p>
            <ul>
              <li>The product is out of stock or discontinued after order placement.</li>
              <li>There are pricing or product-information inaccuracies due to technical or human error.</li>
              <li>A fraudulent transaction is suspected, or payment/delivery details cannot be verified.</li>
              <li>The delivery address falls outside the current serviceable area.</li>
              <li>Force majeure events prevent fulfilment.</li>
            </ul>
            <p>Noorika will notify you by email/SMS promptly and any amount paid will be refunded within 7 business days.</p>
          </>
        )
      },
      {
        title: 'What happens with repeated COD cancellations?',
        content: (
          <p>Repeated non-acceptance or cancellation of COD orders may result in COD being disabled for your account, at Noorika's discretion, to prevent misuse.</p>
        )
      },
      {
        title: 'Can I modify my order before dispatch?',
        content: (
          <p>Requests to modify an order, including address, item or quantity, can only be accommodated before dispatch, subject to feasibility. Contact <strong>hello@noorikajewels.com</strong> with your order number as soon as possible.</p>
        )
      },
      {
        title: 'How do I request a cancellation?',
        content: (
          <ul>
            <li><strong>Email:</strong> hello@noorikajewels.com with subject line "Cancel Order – [Order Number]".</li>
            <li><strong>Phone/WhatsApp:</strong> 9899446117, Mon–Fri, 10:00 AM – 5:00 PM IST.</li>
            <li><strong>My Orders:</strong> Use your Noorika account where the self-service option is available.</li>
          </ul>
        )
      },
      {
        title: 'How do I contact the Grievance Officer?',
        content: (
          <p><strong>Mr Ashish Chuadhary</strong><br />Email: grievance@xaaj.in<br />Complaints regarding cancellations are acknowledged within 48 hours and resolved within one month, in accordance with the Consumer Protection (E-Commerce) Rules, 2020.</p>
        )
      }
    ]

    return (
      <SimplePage
        policy
        eyebrow="Cancellation Policy"
        title="Cancellation made simple."
        intro="Need to cancel an order? Here's when and how you can do it."
        effectiveDate="12/09/2026"
      >
        <PolicyAccordion sections={sections} />
      </SimplePage>
    )
  }

  // ==========================================================
  // PRIVACY POLICY
  // ==========================================================

  if (path === '/privacy') {
    return (
      <SimplePage
        eyebrow="Privacy"
        title="Your privacy matters."
      >
        <p className="lead">
          We use your information only to provide
          a smooth and secure shopping experience.
        </p>

        <p>
          Information such as your name, email, phone number
          and delivery address may be used to process orders,
          payments, delivery and customer support.
        </p>

        <p>
          For privacy questions, contact us at hello@noorikajewels.com.
        </p>
      </SimplePage>
    )
  }

  // ==========================================================
  // TERMS & CONDITIONS
  // ==========================================================

  if (path === '/terms') {
    return (
      <SimplePage
        eyebrow="Legal"
        title="Terms & conditions."
      >
        <p className="lead">
          Please read carefully before using xaaj.in.
        </p>

        <p>
          <strong>Effective date:</strong> 12/09/2026
        </p>

        <p>
          These Terms and Conditions ("Terms") govern your access to and use
          of www.xaaj.in and any related mobile application (together, the
          "Platform"), owned and operated by APNP Ventures Pvt Ltd, having its
          registered office at G6/4C DLF GARDEN CITY SECTOR 92 GURGAON 122505
          Haryana and GSTIN 06ABGCA0842A1ZC ("Noorika", "we", "us", "our").
        </p>

        <p>
          By accessing or using the Platform, placing an order, or creating an
          account, you agree to be bound by these Terms, our Privacy Policy,
          Shipping Policy, Return &amp; Refund Policy and Cancellation Policy.
        </p>

        <h2>1. Eligibility</h2>
        <p>
          You must be at least 18 years of age and competent to contract under
          the Indian Contract Act, 1872 to use the Platform and place orders.
          If you are using the Platform on behalf of an entity, you represent
          that you have authority to bind that entity.
        </p>

        <h2>2. Account Registration</h2>
        <ul>
          <li>You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account.</li>
          <li>You agree to provide accurate, current and complete information at registration and checkout, and to update it as necessary.</li>
          <li>Noorika reserves the right to suspend or terminate accounts found to be fraudulent, abusive, or in breach of these Terms.</li>
        </ul>

        <h2>3. Products and Product Descriptions</h2>
        <ul>
          <li>Noorika sells handcrafted ceramic tableware and home products. As each piece is handmade, minor variation in colour, glaze, texture, weight and dimensions between the product image and the item received is normal and not a defect.</li>
          <li>We make reasonable efforts to display product colours, dimensions and details accurately; however, actual colours may vary slightly due to screen/display settings and the handcrafted, hand-glazed nature of the products.</li>
          <li>Country of origin, materials used and care instructions are provided on individual product pages, in accordance with applicable Legal Metrology and consumer protection requirements.</li>
          <li>Products are microwave/dishwasher safe only where expressly stated on the product page; please follow the specific care instructions provided with your order.</li>
        </ul>

        <h2>4. Pricing and Payment</h2>
        <ul>
          <li>All prices are listed in US Dollars (USD). Any applicable taxes and charges are displayed at checkout before you confirm payment. The total price payable, including all applicable charges, is displayed at checkout before you confirm payment.</li>
          <li>We accept payment via credit/debit cards, UPI, net banking, wallets and Cash on Delivery (where available), processed through third-party payment gateways. Noorika does not store your full card details.</li>
          <li>In the event of a pricing or product-information error due to technical glitch or human error, Noorika reserves the right to cancel the affected order and issue a full refund, even after order confirmation.</li>
          <li>Noorika reserves the right to modify prices at any time; changes will not affect orders already confirmed.</li>
        </ul>

        <h2>5. Order Acceptance</h2>
        <p>
          Your order constitutes an offer to purchase. A contract of sale is
          formed only when Noorika sends a dispatch confirmation for the relevant
          item(s); an order confirmation email/SMS is an acknowledgment of
          receipt of your order, not acceptance. Noorika reserves the right to
          refuse or cancel any order for reasons including product
          unavailability, pricing errors, suspected fraud, or delivery-area
          restrictions, as detailed in our Cancellation Policy.
        </p>

        <h2>6. Shipping, Cancellation, Return &amp; Refunds</h2>
        <p>
          Shipping timelines, cancellation windows and return/refund
          eligibility are governed by our Shipping Policy, Cancellation Policy
          and Return &amp; Refund Policy, which form an integral part of these
          Terms.
        </p>

        <h2>7. Intellectual Property</h2>
        <p>
          All content on the Platform — including the Noorika name, logo, product
          designs, photography, graphics, text and layout — is the exclusive
          property of Noorika or its licensors and is protected under applicable
          intellectual property laws. You may not reproduce, distribute,
          modify, or create derivative works from any Platform content without
          our prior written consent.
        </p>

        <h2>8. User Conduct</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Platform for any unlawful purpose or in violation of these Terms.</li>
          <li>Post or transmit any content that is defamatory, obscene, infringing, or otherwise objectionable.</li>
          <li>Attempt to gain unauthorised access to the Platform, other users' accounts, or our systems.</li>
          <li>Use any automated means (bots, scrapers) to access or extract data from the Platform without permission.</li>
          <li>Engage in fraudulent transactions, chargebacks without valid cause, or misuse of promotional offers.</li>
        </ul>

        <h2>9. Reviews and User-Generated Content</h2>
        <p>
          If you submit reviews, photos or other content, you grant Noorika a
          non-exclusive, royalty-free, worldwide licence to use, reproduce and
          display such content for marketing and promotional purposes. Noorika
          does not permit fake or incentivised reviews that misrepresent
          genuine user experience.
        </p>

        <h2>10. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, Noorika's aggregate liability
          arising from your use of the Platform or purchase of products shall
          not exceed the amount paid by you for the specific order giving rise
          to the claim. Noorika shall not be liable for any indirect, incidental
          or consequential damages. Nothing in these Terms limits any liability
          that cannot be excluded under the Consumer Protection Act, 2019, or
          excludes your statutory rights as a consumer.
        </p>

        <h2>11. Indemnity</h2>
        <p>
          You agree to indemnify and hold Noorika, its directors, employees and
          affiliates harmless from any claims, losses or damages arising from
          your breach of these Terms or misuse of the Platform.
        </p>

        <h2>12. Force Majeure</h2>
        <p>
          Noorika shall not be liable for any delay or failure to perform
          resulting from causes beyond its reasonable control, including
          natural disasters, strikes, pandemics, government action, or
          logistics/network disruptions.
        </p>

        <h2>13. Grievance Redressal Mechanism</h2>
        <p>
          In accordance with applicable law, the name and contact details of
          our Grievance Officer are:
        </p>
        <ul>
          <li><strong>Name:</strong> Ashish Chaudhary</li>
          <li><strong>Designation:</strong> Director</li>
          <li><strong>Email:</strong> grievance@xaaj.in</li>
          <li><strong>Address:</strong> G6/4C DLF GARDEN CITY SECTOR 92 GURGAON 122505 HARYANA</li>
          <li><strong>Working hours:</strong> Mon–Fri, 10:00 AM – 5:00 PM IST</li>
        </ul>
        <p>
          The Grievance Officer will acknowledge complaints within 48 hours
          and resolve them within one month of receipt.
        </p>

        <h2>14. Governing Law and Jurisdiction</h2>
        <p>
          These Terms are governed by the laws of India. Subject to the
          dispute-resolution mechanisms available under the Consumer
          Protection Act, 2019, the courts at Gurugram, Haryana shall have
          exclusive jurisdiction over disputes not resolved through such
          consumer fora.
        </p>

        <h2>15. Amendments</h2>
        <p>
          Noorika may revise these Terms from time to time. Continued use of the
          Platform after changes are posted constitutes acceptance of the
          revised Terms. Material changes will be highlighted via the Platform
          or email where feasible.
        </p>

        <h2>16. Contact Us</h2>
        <ul>
          <li><strong>Email:</strong> hello@noorikajewels.com</li>
          <li><strong>Phone:</strong> 9899446117</li>
          <li><strong>Registered Address:</strong> G6/4C DLF GARDEN CITY SECTOR 92 GURGAON 122505 HARYANA</li>
        </ul>
      </SimplePage>
    )
  }

  // ==========================================================
  // CONTACT — PREMIUM CONTACT EXPERIENCE
  // ==========================================================

  if (path === '/contact') {
    return (
      <>
        <Header />
        <style>{`
          .xaaj-contact-page {
            min-height: 68vh;
            padding: clamp(48px, 7vw, 88px) 24px clamp(56px, 8vw, 100px);
            background: linear-gradient(135deg, #f8f4ed 0%, #fffdf9 54%, #f1e8dc 100%);
            color: #292824;
          }
          .xaaj-contact-content {
            width: min(760px, 100%);
            margin: 0 auto;
          }
          .xaaj-contact-content .xaaj-contact-layout {
            display: grid !important;
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 0 !important;
            margin: 0 !important;
          }
          .xaaj-contact-content .xaaj-contact-layout > form {
            padding: clamp(24px, 5vw, 44px) !important;
            border: 1px solid rgba(130, 98, 61, .22) !important;
            border-radius: 4px !important;
            background: rgba(255, 253, 249, .96) !important;
            box-shadow: 0 24px 70px rgba(54, 40, 26, .08) !important;
          }
          .xaaj-contact-content .xaaj-contact-layout > form h2 {
            font-family: Georgia, 'Times New Roman', serif !important;
            font-size: clamp(30px, 4vw, 42px) !important;
            font-weight: 400 !important;
            letter-spacing: -.035em !important;
          }
          .xaaj-contact-content .xaaj-contact-layout > form .eyebrow,
          .xaaj-contact-content .xaaj-contact-fields .eyebrow {
            color: #987044 !important;
            font-size: 10px !important;
            letter-spacing: .17em !important;
            text-transform: uppercase;
          }
          .xaaj-contact-content .xaaj-contact-fields { gap: 16px !important; }
          .xaaj-contact-content .xaaj-contact-fields input,
          .xaaj-contact-content .xaaj-contact-fields textarea {
            border-radius: 2px !important;
            border-color: #ded3c4 !important;
            background: #fff !important;
            font: inherit !important;
            padding: 15px 16px !important;
          }
          .xaaj-contact-content .xaaj-contact-fields input:focus,
          .xaaj-contact-content .xaaj-contact-fields textarea:focus {
            border-color: #987044 !important;
            box-shadow: 0 0 0 3px rgba(152,112,68,.1) !important;
          }
          .xaaj-contact-content .xaaj-contact-fields textarea { min-height: 150px !important; }
          .xaaj-contact-content .xaaj-contact-layout > form > button {
            margin-top: 22px !important;
            min-height: 54px !important;
            border-radius: 2px !important;
            background: #30271f !important;
            border-color: #30271f !important;
            letter-spacing: .12em !important;
            text-transform: uppercase;
            transition: background .2s ease, transform .2s ease;
          }
          .xaaj-contact-content .xaaj-contact-layout > form > button:hover:not(:disabled) {
            background: #8d6842 !important;
            transform: translateY(-1px);
          }
          @media (max-width: 560px) {
            .xaaj-contact-page { padding: 34px 15px 48px; }
            .xaaj-contact-content .xaaj-contact-fields { grid-template-columns: 1fr !important; }
            .xaaj-contact-content .xaaj-contact-fields label { grid-column: 1 / -1 !important; }
          }
        `}</style>
        <main className="xaaj-contact-page">
          <section className="xaaj-contact-content" aria-label="Contact Noorika Jewels">
            <ContactForm />
          </section>
        </main>
        <Footer />
      </>
    )
  }

  // FAQ content is kept unchanged until the client supplies final copy.
  if (path === '/faq') {
    return (
      <SimplePage
        eyebrow="We are here"
        title="How can we help?"
      >
        <p className="lead">
          Questions about an order, a piece
          or the making process? Write to
          hello@noorikajewels.com and we’ll get back
          to you within two working days.
        </p>

        <div className="faq-list">
          <details open>
            <summary>How long does delivery take?</summary>
            <p>
              Most orders arrive within
              3–7 working days across India.
            </p>
          </details>

          <details>
            <summary>Are the pieces dishwasher safe?</summary>
            <p>
              Yes. Our tableware is made for
              everyday use and is dishwasher safe.
            </p>
          </details>

          <details>
            <summary>Can I return my order?</summary>
            <p>
              Absolutely. We offer easy returns
              within 7 days of delivery.
            </p>
          </details>
        </div>
      </SimplePage>
    )
  }

  // ==========================================================
  // DEFAULT ROUTE
  // ==========================================================

  return <Home />
}


// Noorika styles are embedded here so App.jsx is self-contained.
const NOORIKA_CSS = ":root{--wood-paper:#f5f2ec;--wood-white:#fbf9f5;--wood-ink:#292823;--wood-muted:#716b62;--wood-line:#ded8ce;--wood-serif:'Playfair Display',Georgia,serif;--wood-sans:'DM Sans',Arial,sans-serif}\nbody{font-family:var(--wood-sans);color:var(--wood-ink);background:var(--wood-paper)}\n.wood-announcement{height:35px;background:#292821;color:#f8f5ef;display:flex;align-items:center;justify-content:center;gap:13px;padding:0 5.8%;font-size:10px;letter-spacing:.01em;position:relative;z-index:1001}\n.wood-announcement i{height:13px;width:1px;background:#827e74}.wood-announcement-right{position:absolute;right:5.8%;display:flex;gap:28px;color:#d4d0c8}\n.wood-header{height:63px;background:#fbf9f5;border-bottom:1px solid #e4dfd7;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 5.8%;position:sticky;top:0;z-index:1000;color:var(--wood-ink)}\n.wood-wordmark{justify-self:start;display:flex;align-items:center;justify-content:flex-start;text-decoration:none!important;color:var(--wood-ink)!important;width:clamp(150px,17vw,245px);height:54px;white-space:nowrap;overflow:hidden}.wood-wordmark img{display:block;max-width:100%;width:100%;height:100%;object-fit:contain;object-position:left center}.wood-wordmark-text{display:none;font-size:22px;letter-spacing:.23em;font-weight:500;white-space:nowrap}\n.wood-nav{display:flex;align-items:center;gap:clamp(17px,2.2vw,36px);height:100%}.wood-nav>a{height:100%;display:flex;align-items:center;gap:5px;text-decoration:none;color:var(--wood-ink);font-size:12px;white-space:nowrap;transition:opacity .2s}.wood-nav>a:hover{opacity:.58}\n.wood-header-actions{justify-self:end;display:flex;align-items:center;gap:18px}.wood-header-actions button,.wood-mobile-menu{border:0;background:transparent;color:inherit;padding:3px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.wood-header-actions button:hover{opacity:.6}.wood-action-search{gap:8px!important;font-size:12px}.wood-bag{position:relative}.wood-bag b{position:absolute;top:-8px;right:-8px;min-width:16px;height:16px;border-radius:50%;background:#292823;color:#fff;font-size:9px;font-weight:500;display:grid;place-items:center}.wood-mobile-menu{display:none}\n.wood-mega-menu{position:absolute;top:100%;left:0;width:100%;min-height:280px;background:#f8f5ef;box-shadow:0 18px 32px #211e1714;border-top:1px solid #e9e3da;display:grid;grid-template-columns:.8fr 1fr 1fr;gap:38px;padding:38px 12.2% 36px;z-index:1005}.wood-mega-links{display:flex;flex-direction:column;align-items:flex-start;gap:15px}.wood-mega-links>a{font-size:12px;text-decoration:none;color:var(--wood-ink);text-transform:uppercase;letter-spacing:.07em}.wood-kicker{display:block;font-size:10px;line-height:1.4;letter-spacing:.22em;text-transform:uppercase;font-weight:700;color:#756e62}.wood-mega-feature{display:grid;grid-template-columns:42% 1fr;gap:16px;align-items:center;text-decoration:none;color:var(--wood-ink);min-width:0}.wood-mega-feature img{width:100%;height:126px;object-fit:cover}.wood-mega-feature span{display:flex;flex-direction:column;align-items:flex-start;gap:8px}.wood-mega-feature small{font-size:9px;letter-spacing:.16em}.wood-mega-feature strong{font:500 22px/1.1 var(--wood-serif)}.wood-mega-feature em{font-size:11px;font-style:normal}.wood-mega-close{position:absolute;top:20px;right:5.8%;border:0;background:none;cursor:pointer}\n.wood-search-panel{position:sticky;top:63px;z-index:999;background:#fbf9f5;padding:18px 6%;display:flex;align-items:center;gap:16px;border-bottom:1px solid var(--wood-line)}.wood-search-panel input{flex:1;border:0;border-bottom:1px solid var(--wood-line);background:transparent;padding:12px 4px;font:14px var(--wood-sans);outline:none}.wood-search-panel button{display:flex;align-items:center;gap:8px;border:0;background:transparent;cursor:pointer;font-size:12px}\n.wood-home{background:var(--wood-paper);overflow:hidden}.wood-hero{height:440px;min-height:0;position:relative;overflow:hidden;background:#777064;color:#fff}.wood-hero-media,.wood-hero-shade{position:absolute;inset:0}.wood-hero-media img,.wood-hero-media video{position:absolute;width:100%;height:100%;inset:0;object-fit:cover;opacity:0;transition:opacity .9s ease;display:block}.wood-hero-media img.is-active,.wood-hero-media video.is-active{opacity:1}.wood-hero-shade{background:linear-gradient(90deg,rgba(25,23,19,.68) 0%,rgba(25,23,19,.43) 32%,rgba(25,23,19,.08) 70%,rgba(25,23,19,0) 100%)}.wood-hero-copy{position:absolute;top:50%;left:9.6%;transform:translateY(-51%);max-width:540px}.wood-hero-copy .wood-kicker{color:#fff;font-size:10px;letter-spacing:.24em;margin-bottom:17px}.wood-hero-copy h1{font:400 clamp(54px,5.1vw,78px)/.96 var(--wood-serif);letter-spacing:-.055em;margin:0 0 24px;color:#fff}.wood-hero-copy p{font-size:15px;line-height:1.75;margin:0 0 23px;color:#f4f0e9}.wood-primary-button{display:inline-flex;align-items:center;gap:26px;padding:16px 19px;background:#fbf9f5;color:#292823;text-decoration:none;font-size:12px;min-height:48px;transition:background .25s,color .25s}.wood-primary-button:hover{background:#292823;color:#fff}.wood-hero-pagination{position:absolute;left:9.6%;right:9.6%;bottom:22px;display:flex;align-items:center;justify-content:flex-end}.wood-hero-numbers{display:flex;align-items:center;gap:24px}.wood-hero-numbers button{border:0;background:transparent;color:#fff;padding:4px 0;font:11px var(--wood-sans);cursor:pointer;opacity:.72;position:relative}.wood-hero-numbers button.active{opacity:1}.wood-hero-numbers button.active:after{content:'';position:absolute;left:29px;top:50%;width:24px;height:1px;background:#fff}.wood-hero-arrows{display:flex;gap:8px}.wood-hero-arrows button{width:40px;height:40px;border:1px solid #ffffff9c;border-radius:50%;color:#fff;background:transparent;font-size:19px;cursor:pointer;transition:background .2s}.wood-hero-arrows button:hover{background:#ffffff2b}\n.wood-space-section{padding:20px 5.8% 64px;display:grid;grid-template-columns:clamp(205px,14.2vw,290px) minmax(0,1fr);gap:40px;align-items:center;min-width:0}.wood-section-intro{min-width:0;align-self:center}.wood-section-intro h2{display:block;overflow:visible;line-height:1.12;padding-block:2px;margin-top:0}.wood-section-intro h2,.wood-products-intro h2,.wood-mobile-section-heading h2{font:500 32px/1.12 var(--wood-serif);letter-spacing:-.04em;margin:0 0 13px}.wood-section-intro p,.wood-products-intro p{font-size:13px;line-height:1.65;color:var(--wood-muted);margin:0 0 22px}.wood-section-intro>a,.wood-products-intro>a,.wood-mobile-section-heading>a{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--wood-ink);font-size:11px;border-bottom:1px solid #777064;padding-bottom:6px}.wood-space-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.wood-space-card{height:clamp(190px,13.8vw,285px);position:relative;overflow:hidden;display:block;background:#d5cec2;color:#fff;text-decoration:none}.wood-space-card:after{content:'';position:absolute;inset:30% 0 0;background:linear-gradient(transparent,rgba(22,20,17,.58))}.wood-space-card img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .7s cubic-bezier(.2,.7,.2,1)}.wood-space-card:hover img{transform:scale(1.045)}.wood-space-card>span{position:absolute;z-index:1;left:16px;bottom:16px;display:flex;align-items:center;gap:7px;font:500 clamp(18px,1.65vw,25px)/1 var(--wood-serif);color:#fff}.wood-space-card>span svg{stroke-width:1.5}\n.wood-products-section{padding:5px 5.8% 82px;display:grid;grid-template-columns:205px minmax(0,1fr);gap:40px}.wood-products-intro{padding-top:4px}.wood-products-content{min-width:0}.wood-product-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px 16px;align-items:start}.wood-product-grid .product-card{min-width:0;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible;display:flex;flex-direction:column}.wood-product-grid .product-image{position:relative;aspect-ratio: .78 / 1;overflow:hidden;background:#e4dfd7;border-radius:0;margin:0}.wood-product-grid .product-image-link{display:block;width:100%;height:100%;position:absolute;inset:0}.wood-product-grid .product-image-primary,.wood-product-grid .product-image-secondary{width:100%;height:100%;object-fit:cover;display:block;transition:opacity .45s ease,transform .7s ease}.wood-product-grid .product-image-primary{position:relative}.wood-product-grid .product-image-secondary{position:absolute;inset:0;opacity:0}.wood-product-grid .product-card:hover .product-image-primary{transform:scale(1.025)}.wood-product-grid .product-card:hover .product-image-secondary{opacity:1}@media(max-width:760px){.wood-product-grid .product-image-secondary{display:none!important;opacity:0!important}.wood-product-grid .product-card:hover .product-image-primary{transform:none!important}}.wood-product-grid .heart{position:absolute;top:12px;right:12px;width:30px;height:30px;border:0;background:transparent;color:#292823;padding:4px;z-index:2}.wood-product-grid .heart svg{width:20px;height:20px}.wood-product-grid .heart-tooltip{display:none}.wood-product-grid .product-image-bottom-spacer{display:none}.wood-product-grid .product-copy{padding:11px 0 0;display:flex;flex-direction:column;gap:4px}.wood-product-grid .product-meta{display:none}.wood-product-grid .product-title-link{text-decoration:none;color:var(--wood-ink)}.wood-product-grid .product-title-link h3{font:400 13px/1.4 var(--wood-sans);margin:0;color:var(--wood-ink)}.wood-product-grid .product-description{font-size:11px;line-height:1.4;color:#827b70;margin:0;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.wood-product-grid .rating{display:none}.wood-product-grid .product-bottom-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:1px}.wood-product-grid .price{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.wood-product-grid .price strong{font-size:12px;font-weight:500;color:var(--wood-ink)}.wood-product-grid .price del,.wood-product-grid .save-badge{display:none}.wood-product-grid .add{border:1px solid #d4cec4;background:transparent;color:var(--wood-ink);border-radius:0;min-height:30px;padding:5px 8px;font-size:10px;opacity:0;transition:opacity .2s,background .2s;white-space:nowrap}.wood-product-grid .product-card:hover .add,.wood-product-grid .add:focus{opacity:1}.wood-product-grid .add:hover{background:var(--wood-ink);color:#fff}.wood-product-grid .add-label{font-size:10px}.wood-product-grid .add-icon,.wood-product-grid .add-shine{display:none}.wood-empty-products{grid-column:1/-1;color:var(--wood-muted);font-size:13px;padding:35px 0}.wood-mobile-section-heading{display:none}\n.wood-editorial{display:grid;grid-template-columns:.78fr 1.22fr;min-height:470px;background:#e9e3d9}.wood-editorial-copy{padding:70px clamp(30px,8vw,120px);display:flex;flex-direction:column;align-items:flex-start;justify-content:center}.wood-editorial-copy h2{font:400 clamp(42px,4.5vw,65px)/1.02 var(--wood-serif);letter-spacing:-.05em;margin:18px 0 20px}.wood-editorial-copy h2 em{font-weight:400;color:#8d6f54}.wood-editorial-copy p{max-width:390px;font-size:13px;line-height:1.85;color:#716b62;margin:0 0 24px}.wood-outline-button{display:inline-flex;align-items:center;gap:18px;padding:13px 17px;border:1px solid #a9a094;color:var(--wood-ink);text-decoration:none;font-size:11px}.wood-outline-button:hover{background:#292823;color:#fff;border-color:#292823}.wood-editorial-image{min-height:420px;overflow:hidden}.wood-editorial-image img{width:100%;height:100%;object-fit:cover;display:block}.wood-service-strip{padding:30px 5.8%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;border-bottom:1px solid var(--wood-line)}.wood-service-strip>div{display:flex;align-items:center;justify-content:center;gap:13px}.wood-service-strip svg{flex-shrink:0;stroke-width:1.25}.wood-service-strip span{display:flex;flex-direction:column;gap:4px}.wood-service-strip strong{font-size:11px;font-weight:600}.wood-service-strip small{font-size:10px;color:var(--wood-muted)}\n/* Footer keeps the original links and newsletter integrations, with the new visual language. */\n.footer{background:#292823!important;color:#f6f2ea!important;padding-top:54px!important}.footer .footer-main{max-width:none!important;padding-left:5.8%!important;padding-right:5.8%!important}.footer .wood-footer-wordmark{display:flex!important;flex-direction:column;align-items:flex-start;gap:12px;text-decoration:none!important;color:#f6f2ea!important}.footer .wood-footer-wordmark span{font-size:21px;letter-spacing:.2em;font-weight:500}.footer .footer-main h4{font-size:11px!important;letter-spacing:.14em;text-transform:uppercase}.footer a{color:inherit}.footer .footer-bottom{padding-left:5.8%!important;padding-right:5.8%!important}\n/* Reuse the existing newsletter and content pages without changing their data flow. */\n.newsletter{background:#e9e3d9!important;color:var(--wood-ink)!important}.newsletter .eyebrow{color:#796d5d!important}.newsletter h2{font-family:var(--wood-serif)!important}.newsletter form input{border-radius:0!important}.newsletter form button{border-radius:0!important}\n@media(max-width:1100px){.wood-header{padding:0 3.5%}.wood-wordmark{font-size:19px;letter-spacing:.18em}.wood-wordmark-text{font-size:19px;letter-spacing:.18em}.wood-nav{gap:14px}.wood-nav>a{font-size:11px}.wood-header-actions{gap:12px}.wood-space-section,.wood-products-section{padding-left:4%;padding-right:4%;grid-template-columns:170px minmax(0,1fr);gap:25px}.wood-product-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.wood-product-grid .product-card:nth-child(n+5){display:none}.wood-announcement-right{right:3.5%}}\n@media(max-width:780px){.wood-announcement{height:32px;font-size:9px;padding:0 12px;gap:8px}.wood-announcement-right{display:none}.wood-header{height:62px;padding:0 18px;grid-template-columns:36px 1fr auto;gap:10px}.wood-mobile-menu{display:inline-flex;justify-self:start}.wood-wordmark{justify-self:center;width:clamp(120px,38vw,170px);font-size:18px;letter-spacing:.18em}.wood-wordmark img{object-position:center}.wood-wordmark-text{font-size:18px;letter-spacing:.18em}.wood-nav{display:none;position:absolute;top:100%;left:0;right:0;height:auto;background:#fbf9f5;padding:12px 22px 24px;box-shadow:0 16px 20px #211e1714;align-items:stretch;flex-direction:column;gap:0}.wood-nav.is-open{display:flex}.wood-nav>a{min-height:47px;border-bottom:1px solid #e9e3da;justify-content:space-between;font-size:13px}.wood-header-actions{gap:11px}.wood-action-search span{display:none}.wood-header-actions button svg{width:19px;height:19px}.wood-header-actions button:first-child{display:inline-flex}.wood-header-actions button:nth-child(2){display:none}.wood-bag b{top:-6px;right:-6px}.wood-mega-menu{display:none}.wood-search-panel{top:62px;padding:12px 18px;gap:10px}.wood-search-panel input{min-width:0}.wood-hero{height:615px;min-height:0;max-height:none}.wood-hero-shade{background:linear-gradient(90deg,rgba(25,23,19,.62),rgba(25,23,19,.12)),linear-gradient(0deg,rgba(25,23,19,.28),transparent 50%)}.wood-hero-copy{left:7%;right:6%;top:49%;max-width:460px}.wood-hero-copy h1{font-size:clamp(52px,12vw,72px)}.wood-hero-copy p{font-size:13px}.wood-hero-pagination{left:7%;right:7%;bottom:18px}.wood-space-section{padding:42px 18px 48px;display:block}.wood-section-intro{display:grid;grid-template-columns:1fr auto;align-items:end;margin-bottom:20px}.wood-section-intro h2{font-size:29px;margin:0}.wood-section-intro p{grid-column:1;grid-row:2;margin:8px 0 0;font-size:12px}.wood-section-intro>a{grid-column:2;grid-row:1/3;align-self:end}.wood-space-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.wood-space-card{height:clamp(175px,51vw,260px)}.wood-space-card>span{left:12px;bottom:13px;font-size:21px}.wood-products-section{padding:5px 18px 55px;display:block}.wood-products-intro{display:none}.wood-mobile-section-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:17px}.wood-mobile-section-heading h2{font-size:29px;margin:0}.wood-mobile-section-heading>a{font-size:11px}.wood-product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 12px}.wood-product-grid .product-card:nth-child(n+5){display:flex}.wood-product-grid .product-image{aspect-ratio:.79/1}.wood-product-grid .product-copy{padding-top:9px}.wood-product-grid .product-title-link h3{font-size:12px}.wood-product-grid .product-description{font-size:10px}.wood-product-grid .price strong{font-size:12px}.wood-product-grid .add{opacity:1;padding:5px 6px;min-height:27px}.wood-product-grid .add-label{font-size:9px}.wood-product-grid .heart{top:8px;right:8px}.wood-editorial{grid-template-columns:1fr}.wood-editorial-copy{padding:48px 24px 42px;order:2}.wood-editorial-copy h2{font-size:48px}.wood-editorial-image{min-height:290px;height:65vw;order:1}.wood-service-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:23px 12px;padding:25px 18px}.wood-service-strip>div{justify-content:flex-start;gap:10px}.wood-service-strip svg{width:20px}.wood-service-strip strong{font-size:10px}.wood-service-strip small{font-size:9px}.footer .footer-main{padding-left:22px!important;padding-right:22px!important}.footer .footer-bottom{padding-left:22px!important;padding-right:22px!important}.footer .wood-footer-wordmark span{font-size:18px}}\n@media(max-width:390px){.wood-wordmark{font-size:15px;letter-spacing:.16em}.wood-wordmark-text{font-size:15px;letter-spacing:.16em}.wood-header-actions{gap:8px}.wood-header-actions button svg{width:18px;height:18px}.wood-hero{height:540px}.wood-hero-copy h1{font-size:49px}.wood-space-card>span{font-size:18px}.wood-product-grid .product-bottom-row{align-items:flex-start;flex-direction:column}.wood-product-grid .add{width:100%}.wood-service-strip{grid-template-columns:1fr 1fr}}\n.wood-demo-product{min-width:0;display:flex;flex-direction:column;align-items:stretch}.wood-demo-image{aspect-ratio:.78/1;position:relative;display:block;overflow:hidden;background:#e4dfd7;color:var(--wood-ink)}.wood-demo-image img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .7s ease}.wood-demo-product:hover .wood-demo-image img{transform:scale(1.035)}.wood-demo-heart{position:absolute;right:12px;top:12px}.wood-demo-quick{position:absolute;bottom:0;left:0;right:0;padding:11px 6px;text-align:center;background:#fbf9f5eF;color:var(--wood-ink);font-size:11px;transform:translateY(100%);transition:transform .25s}.wood-demo-product:hover .wood-demo-quick{transform:translateY(0)}.wood-demo-name{margin-top:11px;font-size:13px;line-height:1.4;text-decoration:none;color:var(--wood-ink)}.wood-demo-product p{margin:3px 0 5px;font-size:11px;color:#827b70}.wood-demo-product>strong{font-size:12px;font-weight:500}@media(max-width:780px){.wood-demo-heart{top:8px;right:8px}.wood-demo-name{font-size:12px}.wood-demo-quick{transform:none;font-size:10px;padding:8px 4px}}\n@media(min-width:781px){.wood-hero{height:440px;min-height:0}.wood-space-section{padding-top:24px}.wood-section-intro{overflow:visible;align-self:center}.wood-section-intro h2{display:block;overflow:visible;line-height:1.12;margin:0 0 13px;padding:2px 0}}\n/* Homepage Best Sellers: clean editorial product layout matching the Oak Lounge reference. */\n.wood-product-grid .wood-home-product{min-width:0;display:flex;flex-direction:column;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible}\n/* Best Sellers image ratio matches reference: 206 x 265 */.wood-product-grid .wood-home-product-image{position:relative;width:100%;aspect-ratio:206/265;height:auto;min-height:0;overflow:hidden;background:#e4dfd7;border-radius:0}\n.wood-product-grid .wood-home-product-image>a{position:absolute;inset:0;display:block;width:100%;height:100%;overflow:hidden}\n.wood-product-grid .wood-home-product-image img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .65s ease}\n.wood-product-grid .wood-home-product:hover .wood-home-product-image img{transform:scale(1.045)}\n.wood-product-grid .wood-home-product-quick{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:10px 8px;background:rgba(251,249,245,.94);color:var(--wood-ink);font-size:12px;letter-spacing:.01em;transform:translateY(101%);opacity:0;transition:transform .28s ease,opacity .28s ease}\n.wood-product-grid .wood-home-product:hover .wood-home-product-quick,.wood-product-grid .wood-home-product:focus-within .wood-home-product-quick{transform:translateY(0);opacity:1}\n.wood-product-grid .wood-home-product-image-link:focus-visible{outline:2px solid var(--wood-ink);outline-offset:-3px}\n.wood-product-grid .wood-home-product-heart{position:absolute;top:10px;right:10px;width:30px;height:30px;display:grid;place-items:center;padding:0;border:0;background:transparent;color:#292823;cursor:pointer}\n.wood-product-grid .wood-home-product-details{padding:11px 0 0;min-width:0}\n.wood-product-grid .wood-home-product-title-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}\n.wood-product-grid .wood-home-product-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;color:var(--wood-ink);font-size:13px;line-height:1.4}\n.wood-product-grid .wood-home-product-price{flex-shrink:0;color:var(--wood-ink);font-size:12px;font-weight:500;white-space:nowrap}\n.wood-product-grid .wood-home-product-material{margin:7px 0 0;color:#827b70;font-size:11px;line-height:1.4}\n@media(max-width:780px){.wood-product-grid .wood-home-product-image{aspect-ratio:.78/1}.wood-product-grid .wood-home-product-heart{top:8px;right:8px}.wood-product-grid .wood-home-product-name{font-size:12px}.wood-product-grid .wood-home-product-price{font-size:12px}.wood-product-grid .wood-home-product-material{font-size:10px;margin-top:5px}.wood-product-grid .wood-home-product-title-row{gap:5px}}\n\n\n\n/* NOORIKA SHOP COLLECTION */\n.wood-shop-sort-label{display:flex;align-items:center;justify-content:flex-end;gap:12px;min-width:220px;color:#292823;font-family:var(--wood-sans)}\n.wood-shop-sort-caption{flex:0 0 auto;font-size:12px;color:#716b62}\n.wood-shop-sort-label select{appearance:auto;min-width:170px;max-width:100%;padding:10px 26px 10px 2px;border:0;border-bottom:1px solid #292823;border-radius:0;background:transparent;color:#292823;font:400 13px/1.4 var(--wood-sans);cursor:pointer;outline-offset:4px}\n.wood-shop-sort-label select:focus-visible{outline:1px solid #8d806e}\n.wood-shop-page .breadcrumbs a{color:inherit;text-decoration:none}\n.wood-shop-title{align-items:flex-end;gap:32px}\n.wood-shop-title h1{max-width:900px}\n.wood-shop-title p{max-width:620px}\n.wood-shop-sort-label select{min-width:170px}\n.wood-shop-filters{display:flex;gap:30px;align-items:center;overflow-x:auto;white-space:nowrap;scrollbar-width:none}\n.wood-shop-filters::-webkit-scrollbar{display:none}\n.wood-shop-filters a{flex:0 0 auto;text-decoration:none}\n.wood-shop-filters a.active{color:#292824;border-bottom-color:#292824}\n.wood-shop-result-count{margin:22px 0 18px;color:#777167;font-size:12px;letter-spacing:.04em}\n.wood-shop-grid{align-items:start}\n.wood-shop-empty{grid-column:1/-1;min-height:300px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:48px 0 64px;border-top:1px solid #e5dfd5}\n.wood-shop-empty h2{margin:12px 0;font-family:Georgia,\"Times New Roman\",serif;font-size:clamp(28px,3vw,42px);font-weight:400;line-height:1.12;color:#292824}\n.wood-shop-empty p{max-width:470px;margin:0;color:#777167;font-size:15px;line-height:1.8}\n.wood-shop-reset{display:inline-flex;align-items:center;gap:12px;margin-top:24px;padding:13px 0;border-bottom:1px solid #292824;color:#292824;text-decoration:none;font-size:13px}\n.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}\n@media(max-width:780px){.wood-shop-title{align-items:flex-start;flex-direction:column;gap:20px}.wood-shop-title h1{font-size:clamp(42px,11vw,64px)}.wood-shop-filters{gap:22px}.wood-shop-empty{min-height:240px;padding:34px 0 48px}.wood-shop-result-count{margin:18px 0 14px}}"


const NOORIKA_FOOTER_CSS = `
.newsletter {
  position: relative; overflow: hidden; padding: clamp(54px, 7vw, 86px) 24px;
  text-align: center; background: #2a1c13; color: #fbf5eb; border-top: 1px solid #493427;
}
.newsletter:before, .newsletter:after { content: ""; position: absolute; top: 50%; width: min(13vw, 180px); height: 1px; background: #b18a58; opacity: .65; }
.newsletter:before { left: 0; } .newsletter:after { right: 0; }
.newsletter .eyebrow { color: #d0ad7b; font-size: 10px; letter-spacing: .24em; text-transform: uppercase; }
.newsletter h2 { margin: 16px 0 12px; font: 400 clamp(35px, 4vw, 56px)/1.08 var(--tpe-serif, Georgia, serif); letter-spacing: -.035em; color: #fff8ef; }
.newsletter p { max-width: 520px; margin: 0 auto 25px; color: #d6c8b8; font-size: 13px; line-height: 1.8; }
.newsletter form { display: flex; width: min(100%, 520px); min-height: 54px; margin: 0 auto; border-bottom: 1px solid rgba(240,224,202,.6); background: transparent; }
.newsletter form input { flex: 1; min-width: 0; border: 0; outline: 0; padding: 0 12px; background: transparent; color: #fff8ef; font: 13px var(--tpe-sans, Arial, sans-serif); }
.newsletter form input::placeholder { color: #c6b5a3; }
.newsletter form input:focus-visible { box-shadow: inset 0 -2px 0 #c5a16a; }
.newsletter form button { display: inline-flex; align-items: center; justify-content: center; gap: 12px; min-width: 132px; padding: 0 14px; border: 0; background: transparent; color: #e6c28e; font: 600 11px var(--tpe-sans, Arial, sans-serif); letter-spacing: .1em; text-transform: uppercase; cursor: pointer; transition: color .2s ease; }
.newsletter form button:hover:not(:disabled) { color: #fff8ef; }
.newsletter form button:disabled { opacity: .7; }
@media(max-width:780px) {
  .newsletter { padding: 48px 24px 52px; }
  .newsletter:before, .newsletter:after { display: none; }
  .newsletter .eyebrow { font-size: 9px; letter-spacing: .18em; }
  .newsletter h2 { margin-top: 14px; font-size: clamp(34px, 9vw, 44px); }
  .newsletter p { max-width: 360px; margin-bottom: 22px; font-size: 12px; }
  .newsletter form { flex-direction: row; gap: 0; min-height: 52px; }
  .newsletter form input { width: 100%; padding: 0 4px; font-size: 12px; }
  .newsletter form button { min-width: 44px; width: 44px; padding: 0; font-size: 0; }
  .newsletter form button svg { width: 19px; height: 19px; }
}
`;

const PERFUME_ESSENCE_CSS = `
:root{--tpe-paper:#f5f0e7;--tpe-ivory:#fbf8f1;--tpe-ink:#211811;--tpe-muted:#75685a;--tpe-gold:#c5a16a;--tpe-line:#dfd2bf;--tpe-serif:'Playfair Display',Georgia,serif;--tpe-sans:'DM Sans',Arial,sans-serif}
body{font-family:var(--tpe-sans);background:var(--tpe-paper);color:var(--tpe-ink)}
.tpe-announcement{height:30px;background:#2a1c13;color:#f4ead9;font-size:9px;letter-spacing:.14em;text-transform:uppercase}.tpe-announcement-right{font-size:9px;letter-spacing:.12em}
.tpe-header{height:78px;background:rgba(251,248,241,.97);grid-template-columns:1fr auto 1fr;padding:0 5.2%;border-bottom:1px solid #e8dfd2;backdrop-filter:blur(14px)}.tpe-wordmark{justify-self:center;width:118px;height:70px;justify-content:center;overflow:visible}.tpe-wordmark img{width:100%;height:100%;object-fit:contain;object-position:center}.tpe-wordmark .wood-wordmark-text{font-size:9px;letter-spacing:.12em;white-space:normal;text-align:center}.tpe-nav{grid-column:2;grid-row:1;gap:clamp(17px,2.4vw,38px)}.tpe-nav>a,.tpe-collection-trigger{font:500 11px var(--tpe-sans);letter-spacing:.025em;color:#33271d}.tpe-nav>a{position:relative}.tpe-nav>a:after{content:'';position:absolute;left:0;right:100%;bottom:20px;height:1px;background:#a57a43;transition:right .25s}.tpe-nav>a:hover:after{right:0}.tpe-collection-trigger{height:100%;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;cursor:pointer;white-space:nowrap}.tpe-collection-trigger:hover,.tpe-collection-trigger.is-active{color:#9a6c35}.tpe-header-actions{gap:19px}.tpe-header-actions button{color:#34271d}.tpe-mega-menu{position:absolute;top:100%;left:0;right:0;width:100%;display:grid;grid-template-columns:.85fr 1fr 1.35fr;gap:5vw;padding:38px 7%;background:#fbf8f1;border-top:1px solid #e5d9c8;box-shadow:0 25px 45px #21181118;z-index:1005}.tpe-mega-intro h3{font:400 34px/1.05 var(--tpe-serif);margin:15px 0 12px}.tpe-mega-intro h3 em{color:#987044;font-weight:400}.tpe-mega-intro p{max-width:260px;color:#75685a;font-size:12px;line-height:1.8}.tpe-eyebrow{font:600 9px/1.5 var(--tpe-sans);letter-spacing:.22em;color:#987044;text-transform:uppercase}.tpe-mega-links{display:flex;flex-direction:column;justify-content:center}.tpe-mega-links a{display:flex;justify-content:space-between;align-items:center;padding:13px 0;border-bottom:1px solid #e7ddcf;color:#35271c;text-decoration:none;font-size:12px}.tpe-mega-links a:hover{color:#9b6e3c}.tpe-mega-feature{display:grid;grid-template-columns:42% 1fr;gap:18px;align-items:center;color:#2c2118;text-decoration:none}.tpe-mega-feature img{width:100%;height:160px;object-fit:cover}.tpe-mega-perfume-feature img{object-position:center 58%;background:#eee4d5}.tpe-mega-feature span{display:flex;flex-direction:column;gap:10px}.tpe-mega-feature small{font-size:9px;letter-spacing:.16em;color:#987044}.tpe-mega-feature strong{font:400 25px/1.1 var(--tpe-serif)}.tpe-mega-feature em{display:flex;align-items:center;gap:8px;font-size:10px;font-style:normal;text-transform:uppercase;letter-spacing:.1em}.tpe-search-panel{top:78px;background:#fbf8f1}.tpe-search-panel input{font-family:var(--tpe-sans)}
.tpe-home{background:var(--tpe-paper);color:var(--tpe-ink);overflow:hidden}.tpe-hero{height:min(680px, min(54vw, 680px));min-height:490px;position:relative;overflow:hidden;background:#2a1c13;color:#fff}.tpe-hero-slide{position:absolute;inset:0;background-position:center 48%;background-size:cover;opacity:0;transform:scale(1.035);transition:opacity 1s ease,transform 6s ease;pointer-events:none}.tpe-hero-slide .tpe-hero-admin-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 48%;display:block}.tpe-hero-no-media{background:#2a1c13}.tpe-hero-admin-note{display:block;margin-top:14px;font-size:11px;line-height:1.6;letter-spacing:.04em;color:#e5d6c4;max-width:330px}.tpe-hero-slide.is-active{opacity:1;transform:scale(1)}.tpe-hero-overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(251,249,245,.94) 0%,rgba(251,249,245,.82) 31%,rgba(251,249,245,.20) 57%,rgba(251,249,245,0) 76%)}.tpe-hero-content{position:absolute;left:7.5%;top:50%;transform:translateY(-50%);width:min(590px,48%);animation:tpe-rise .6s ease both}.tpe-hero-content h1{font:500 clamp(42px,5.2vw,76px)/1.02 var(--tpe-sans);letter-spacing:.015em;color:#2b2119;margin:22px 0 18px}.tpe-hero-content h1 span{display:inline-block;margin-top:8px;font-size:.42em;line-height:1.3;letter-spacing:.24em;font-weight:500;color:#8d673e}.tpe-hero-content h1 em{font-style:normal;font-weight:500;color:#8d673e}.tpe-hero-content p{max-width:390px;font-size:15px;line-height:1.8;color:#5f5144;margin:0 0 27px}.tpe-button{display:inline-flex;align-items:center;justify-content:space-between;gap:22px;min-height:48px;padding:0 18px;text-decoration:none;font:600 9px var(--tpe-sans);letter-spacing:.15em;transition:background .25s,color .25s,border-color .25s}.tpe-button-gold{background:#d3b27b;color:#24180f;border:1px solid #d3b27b}.tpe-button-gold:hover{background:#f1dfbf;border-color:#f1dfbf}.tpe-hero-aside{position:absolute;right:6%;top:27%;display:flex;flex-direction:column;align-items:flex-start;gap:14px;font-size:9px;letter-spacing:.2em}.tpe-hero-aside span{writing-mode:vertical-rl;transform:rotate(180deg);color:#e5c99a}.tpe-hero-aside i{height:52px;width:1px;background:#c7a66e}.tpe-hero-aside small{line-height:2;color:#f2e6d6}.tpe-hero-controls{position:absolute;left:9%;right:6%;bottom:27px;display:flex;justify-content:flex-end;align-items:center}.tpe-hero-dots{display:flex;gap:23px}.tpe-hero-dots button{border:0;border-bottom:1px solid transparent;padding:0 0 7px;background:transparent;color:#e5d7c5;font:10px var(--tpe-sans);cursor:pointer;opacity:.65}.tpe-hero-dots button.is-active{opacity:1;border-color:#d3b27b}.tpe-hero-arrows{display:flex;gap:8px}.tpe-hero-arrows button{width:38px;height:38px;border:1px solid #d7c6ad8c;border-radius:50%;background:#1d140b30;color:#fff;font-size:18px;cursor:pointer;transition:background .2s}.tpe-hero-arrows button:hover{background:#c5a16a;color:#211811}.tpe-section-pad{padding:86px 6.2%}.tpe-section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:35px;margin-bottom:31px}.tpe-section-heading h2,.tpe-story-copy h2,.tpe-home-fragrance-copy h2,.tpe-ritual-copy h2{font:400 clamp(36px,4.3vw,58px)/1.06 var(--tpe-serif);letter-spacing:-.045em;margin:13px 0 0;color:#2b2017}.tpe-section-heading h2 em,.tpe-story-copy h2 em,.tpe-home-fragrance-copy h2 em,.tpe-ritual-copy h2 em{font-weight:400;color:#9a7448}.tpe-section-heading>p{max-width:400px;margin:0;color:#75685a;font-size:12px;line-height:1.9}.tpe-category-grid{display:grid;grid-template-columns:1.08fr 1fr 1fr;gap:17px;align-items:stretch}.tpe-category-card{height:clamp(300px,31vw,440px);min-width:0;position:relative;overflow:hidden;color:white;text-decoration:none;background:#9a8266}.tpe-category-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .85s cubic-bezier(.2,.65,.3,1)}.tpe-category-card:hover img{transform:scale(1.045)}.tpe-category-shade{position:absolute;inset:0;background:linear-gradient(0deg,rgba(23,16,10,.78),rgba(23,16,10,.04) 70%)}.tpe-category-copy{position:absolute;left:24px;right:20px;bottom:25px;display:flex;flex-direction:column;align-items:flex-start}.tpe-category-copy small{font-size:9px;letter-spacing:.17em;color:#e0c18d}.tpe-category-copy strong{font:400 clamp(27px,2.6vw,38px)/1.1 var(--tpe-serif);margin:12px 0 8px}.tpe-category-copy em{font-size:12px;font-style:normal;color:#f1e7d9}.tpe-category-copy b{display:flex;align-items:center;gap:10px;margin-top:20px;padding-bottom:7px;border-bottom:1px solid #d4b27b;font-size:9px;letter-spacing:.16em;font-weight:500}.tpe-category-2{margin-top:24px}.tpe-category-3{margin-top:48px}
.tpe-story-band{display:grid;grid-template-columns:1.03fr .97fr;min-height:520px;background:#e9dfd0}.tpe-story-image{min-height:440px;overflow:hidden}.tpe-story-image img{width:100%;height:100%;min-height:100%;object-fit:cover;display:block;transition:transform .9s ease}.tpe-story-band:hover .tpe-story-image img{transform:scale(1.025)}.tpe-story-copy{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:clamp(42px,7vw,100px)}.tpe-story-copy h2{font-size:clamp(42px,5vw,68px);margin:18px 0}.tpe-story-copy p{max-width:410px;font-size:13px;line-height:1.95;color:#6f6254;margin:0 0 27px}.tpe-text-link{display:inline-flex;align-items:center;gap:16px;padding-bottom:8px;border-bottom:1px solid #9b7952;color:#2e2117;text-decoration:none;font:600 9px var(--tpe-sans);letter-spacing:.13em}.tpe-text-link:hover{color:#9a6b37}.tpe-story-index{position:absolute;bottom:28px;right:35px;display:flex;align-items:center;gap:10px;color:#8a7156;font-size:9px;letter-spacing:.15em}.tpe-story-index i{width:34px;height:1px;background:#b8a184}
.tpe-bestsellers{padding-top:88px;padding-bottom:92px}.tpe-section-heading>.tpe-text-link{flex-shrink:0;margin-bottom:5px}.tpe-product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}.tpe-product-item{min-width:0}.tpe-product-image{position:relative;overflow:hidden;background:#e9dfd0;aspect-ratio: .82 / 1}.tpe-product-image>a:first-child{display:block;width:100%;height:100%}.tpe-product-image img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .75s ease}.tpe-product-item:hover .tpe-product-image img{transform:scale(1.045)}.tpe-product-index{display:none!important;visibility:hidden!important}.tpe-bestsellers .tpe-product-image .product-index,.tpe-bestsellers .tpe-product-image .product-number{display:none!important;visibility:hidden!important}.tpe-quick-view{position:absolute;left:12px;right:12px;bottom:12px;display:flex;align-items:center;justify-content:space-between;padding:13px 14px;background:#fbf8f1;color:#2b2017;text-decoration:none;font-size:9px;letter-spacing:.12em;transform:translateY(150%);transition:transform .28s ease}.tpe-product-item:hover .tpe-quick-view,.tpe-product-item:focus-within .tpe-quick-view{transform:translateY(0)}.tpe-product-info{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-top:14px}.tpe-product-info>div{display:flex;flex-direction:column;gap:6px;min-width:0}.tpe-product-info span{font-size:8px;letter-spacing:.14em;color:#9b7952;text-transform:uppercase}.tpe-product-info a{font:400 17px/1.3 var(--tpe-serif);color:#2b2017;text-decoration:none}.tpe-product-info>strong{font-size:12px;font-weight:500;white-space:nowrap;padding-top:12px}.tpe-product-item>p{margin:7px 0 0;color:#817466;font-size:11px;line-height:1.6}
.tpe-home-fragrance{position:relative;display:grid;grid-template-columns:1.15fr .85fr;min-height:520px;background:#211811;color:#fff;overflow:hidden}.tpe-home-fragrance-photo{min-height:440px;overflow:hidden}.tpe-home-fragrance-photo img{width:100%;height:100%;min-height:100%;object-fit:cover;display:block;opacity:.9;transition:transform .9s ease}.tpe-home-fragrance:hover .tpe-home-fragrance-photo img{transform:scale(1.025)}.tpe-home-fragrance-copy{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:clamp(38px,6vw,86px)}.tpe-home-fragrance-copy h2{color:#fff;font-size:clamp(38px,4.4vw,59px);margin:17px 0}.tpe-home-fragrance-copy h2 em{color:#d4b27b}.tpe-home-fragrance-copy p{max-width:390px;color:#d4c4b0;font-size:13px;line-height:1.9;margin:0 0 26px}.tpe-button-outline{border:1px solid #b8945f;color:#f8ead7}.tpe-button-outline:hover{background:#c5a16a;color:#211811}.tpe-fragrance-note{position:absolute;right:4%;bottom:24px;display:flex;align-items:center;gap:13px;color:#d4b27b}.tpe-fragrance-note span{font-size:9px}.tpe-fragrance-note i{width:30px;height:1px;background:#b8945f}.tpe-fragrance-note small{font-size:8px;line-height:1.8;letter-spacing:.12em;color:#e9ddcd}
.tpe-rituals{display:grid;grid-template-columns:minmax(0,.92fr) minmax(320px,1.12fr) minmax(190px,.68fr);gap:clamp(22px,3vw,44px);align-items:center;background:#eee4d5}
.tpe-ritual-copy .tpe-eyebrow{font-family:var(--tpe-sans);font-size:10px;font-weight:700;letter-spacing:.19em}
.tpe-ritual-copy h2{font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(43px,4.2vw,66px);font-weight:500;letter-spacing:-.035em;line-height:.99;margin:20px 0 22px}
.tpe-ritual-emphasis{color:#a47a48;font-style:normal;font-weight:500}
.tpe-ritual-copy p{font-family:var(--tpe-sans);font-size:14px;line-height:1.9;color:#766858;margin:0 0 28px;max-width:390px}
.tpe-ritual-visual{position:relative;height:clamp(300px,29vw,450px);overflow:hidden;background:#d8c4aa}
.tpe-ritual-visual img{width:100%;height:100%;object-fit:cover;object-position:center;display:block;transition:transform .7s ease}
.tpe-ritual-visual:hover img{transform:scale(1.025)}
.tpe-ritual-visual:after{content:'';position:absolute;inset:45% 0 0;background:linear-gradient(transparent,#1b120b88);pointer-events:none}
.tpe-ritual-visual>span{position:absolute;z-index:1;left:clamp(16px,2vw,28px);bottom:clamp(16px,2vw,28px);color:#fff;font-family:var(--tpe-sans);font-size:9px;font-weight:600;letter-spacing:.16em;line-height:1.9}
.tpe-ritual-visual>span strong{font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(22px,2vw,30px);font-weight:600;letter-spacing:.015em}
.tpe-ritual-note{padding:20px 0 20px 24px;border-left:1px solid #d1bda3}
.tpe-ritual-note>span{font-family:var(--tpe-sans);font-size:9px;font-weight:700;letter-spacing:.16em;color:#9b7952}
.tpe-ritual-note p{font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(25px,2.1vw,34px);font-weight:500;line-height:1.22;letter-spacing:-.015em;color:#5b4734;margin-top:22px;font-style:normal}
@media(max-width:1050px){.tpe-rituals{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}.tpe-ritual-note{grid-column:1/-1;border-left:0;border-top:1px solid #d1bda3;padding:20px 0 0}.tpe-ritual-note p{max-width:620px}}
@media(max-width:780px){.tpe-rituals{grid-template-columns:1fr;gap:24px;padding-top:54px;padding-bottom:54px}.tpe-ritual-copy h2{font-size:clamp(42px,11vw,56px)}.tpe-ritual-visual{height:75vw;max-height:440px;min-height:300px}.tpe-ritual-note{padding-top:20px}.tpe-ritual-note p{font-size:28px}}
.tpe-service-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;padding:35px 6.2%;background:#fbf8f1;border-top:1px solid #e4d8c7;border-bottom:1px solid #e4d8c7}.tpe-service-strip>div{display:flex;align-items:center;justify-content:center;gap:13px;min-width:0;color:#96734a}.tpe-service-strip>div+div{border-left:1px solid #e3d8c8}.tpe-service-strip span{display:flex;flex-direction:column;gap:5px}.tpe-service-strip strong{font:400 15px var(--tpe-serif);color:#34271c}.tpe-service-strip small{font-size:10px;color:#817466}
.tpe-home .xaaj-blog-shell{padding-bottom:24px!important;margin-top:0!important}.tpe-home .xaaj-blog-home-content{padding-top:22px!important;padding-bottom:0!important}.tpe-home .wood-blog-section,.tpe-home .blog-section{background:#f5f0e7!important}.tpe-home .wood-footer{margin-top:0}.tpe-home .newsletter{background:#2a1c13;color:#fbf5eb;padding:clamp(54px,7vw,86px) 24px;border-top:1px solid #493427}.tpe-home .newsletter h2{color:#fff8ef}.tpe-home .newsletter p{max-width:520px;color:#d6c8b8}.tpe-home .newsletter form button{background:transparent;color:#e6c28e}.tpe-home .newsletter form button:hover{background:transparent;color:#fff8ef}.tpe-home + .wood-footer{margin-top:0}
@media(max-width:560px){
  .wood-footer{padding:34px 22px 20px!important;background:#f5f0e7}
  .wood-footer-main{grid-template-columns:1fr 1fr!important;gap:22px 18px!important;padding-bottom:28px!important}
  .wood-footer-brand-block{grid-column:1/-1!important;padding-bottom:8px}
  .wood-footer-logo{width:176px!important;height:46px!important}
  .wood-footer-brand-note{margin:10px 0 12px!important}
  .wood-footer-tagline{margin:0 0 16px!important;font:400 13px/1.75 var(--tpe-serif,Georgia,serif)!important;max-width:330px}
  .wood-footer-social{gap:9px!important;margin-top:0!important}
  .wood-footer-social a{width:36px!important;height:36px!important}
  .wood-footer-bottom{padding-top:16px!important;font-size:9px!important;gap:12px!important}
  .wood-footer-legal{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px!important;width:100%}
}

@keyframes tpe-rise{from{opacity:0;transform:translateY(calc(-50% + 12px))}to{opacity:1;transform:translateY(-50%)}}
@media(max-width:1000px){.tpe-header{padding:0 3.5%;grid-template-columns:1fr auto 1fr}.tpe-nav{gap:18px}.tpe-wordmark{width:94px}.tpe-hero{height:560px}.tpe-hero-content{left:6%;width:54%}.tpe-section-pad{padding:65px 4%}.tpe-category-card{height:330px}.tpe-category-copy{left:18px;right:15px}.tpe-story-copy{padding:45px}.tpe-rituals{grid-template-columns:.9fr 1fr}.tpe-ritual-note{grid-column:1/-1;border-left:0;border-top:1px solid #d1bda3;padding:20px 0 0}.tpe-ritual-note p{max-width:620px}.tpe-mega-menu{padding:32px 5%;gap:28px}}
@media(max-width:780px){.tpe-announcement{height:30px;padding:0 10px;font-size:8px;letter-spacing:.08em}.tpe-announcement-right{display:none}.tpe-header{height:66px;padding:0 17px;grid-template-columns:36px 1fr auto;gap:8px}.tpe-wordmark{grid-column:2;grid-row:1;width:98px;height:60px;justify-self:center}.tpe-header .wood-mobile-menu{display:inline-flex;grid-column:1;grid-row:1}.tpe-nav{display:none;position:absolute;top:100%;left:0;right:0;height:auto;background:#fbf8f1;padding:12px 22px 22px;align-items:stretch;flex-direction:column;gap:0;box-shadow:0 18px 28px #21181116}.tpe-nav.is-open{display:flex}.tpe-nav>a,.tpe-collection-trigger{min-height:48px;width:100%;justify-content:space-between;border-bottom:1px solid #e8ddce;font-size:13px}.tpe-nav>a:after{display:none}.tpe-header-actions{grid-column:3;grid-row:1;gap:10px}.tpe-header-actions button svg{width:18px;height:18px}.tpe-header-actions button:nth-child(2){display:none}.tpe-mega-menu{display:none}.tpe-mobile-collection-links{display:flex;flex-direction:column;padding:4px 0 10px 14px;background:#f3eadc}.tpe-mobile-collection-links a{display:flex;align-items:center;justify-content:space-between;min-height:40px;padding:0 8px;border-bottom:1px solid #e2d4c1;color:#5a4530;text-decoration:none;font-size:12px}.tpe-search-panel{top:66px;padding:12px 15px;gap:8px}.tpe-search-panel input{font-size:12px}.tpe-hero{height:650px;min-height:0}.tpe-hero-slide{background-position:60% center}.tpe-hero-overlay{background:linear-gradient(90deg,rgba(251,249,245,.94),rgba(251,249,245,.70) 58%,rgba(251,249,245,.16)),linear-gradient(0deg,rgba(251,249,245,.18),transparent 55%)}.tpe-hero-content{left:6%;right:6%;width:auto;top:46%;max-width:490px}.tpe-hero-content h1{font-size:clamp(36px,9vw,62px);line-height:1.03;letter-spacing:0}.tpe-hero-content h1 span{font-size:.40em;letter-spacing:.16em}.tpe-hero-content p{max-width:320px;font-size:13px;color:#5f5144}.tpe-hero-aside{display:none}.tpe-hero-controls{left:7%;right:7%;bottom:22px}.tpe-section-pad{padding:53px 20px}.tpe-section-heading{align-items:flex-start;flex-direction:column;gap:16px;margin-bottom:23px}.tpe-section-heading h2{font-size:39px}.tpe-section-heading>p{font-size:12px}.tpe-category-grid{grid-template-columns:1fr 1fr;gap:10px}.tpe-category-card{height:clamp(230px,65vw,330px)}.tpe-category-2,.tpe-category-3{margin-top:0}.tpe-category-1{grid-column:1/-1;height:350px}.tpe-category-copy{left:15px;bottom:17px}.tpe-category-copy strong{font-size:27px}.tpe-category-copy em{font-size:11px}.tpe-category-copy b{margin-top:14px}.tpe-story-band{grid-template-columns:1fr}.tpe-story-image{min-height:0;height:78vw;max-height:440px}.tpe-story-copy{padding:42px 24px 62px}.tpe-story-copy h2{font-size:47px}.tpe-story-index{bottom:22px;right:22px}.tpe-bestsellers{padding-top:55px;padding-bottom:58px}.tpe-section-heading>.tpe-text-link{margin-top:0}.tpe-product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 13px}.tpe-product-info a{font-size:15px}.tpe-product-info>strong{font-size:11px}.tpe-product-item>p{font-size:10px}.tpe-quick-view{transform:none;left:7px;right:7px;bottom:7px;padding:10px;font-size:8px}.tpe-home-fragrance{grid-template-columns:1fr}.tpe-home-fragrance-photo{min-height:0;height:65vw;max-height:390px}.tpe-home-fragrance-copy{padding:40px 24px 62px}.tpe-home-fragrance-copy h2{font-size:43px}.tpe-fragrance-note{right:22px;bottom:19px}.tpe-rituals{grid-template-columns:1fr;gap:24px;padding-top:54px;padding-bottom:54px}.tpe-ritual-copy h2{font-size:42px}.tpe-ritual-visual{height:75vw;max-height:400px}.tpe-ritual-note{padding-top:20px}.tpe-ritual-note p{font-size:22px}.tpe-service-strip{grid-template-columns:1fr 1fr;padding:27px 20px;gap:24px 12px}.tpe-service-strip>div{justify-content:flex-start}.tpe-service-strip>div+div{border-left:0}.tpe-service-strip strong{font-size:14px}.tpe-service-strip small{font-size:9px}}
@media(max-width:390px){.tpe-header{padding:0 12px}.tpe-header-actions{gap:7px}.tpe-hero{height:590px}.tpe-hero-content h1{font-size:49px}.tpe-category-1{height:310px}.tpe-category-card{height:240px}.tpe-category-1{height:310px}.tpe-category-copy strong{font-size:23px}.tpe-product-info{flex-direction:column;gap:5px}.tpe-product-info>strong{padding-top:0}.tpe-service-strip{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.tpe-hero-slide,.tpe-hero-content,.tpe-category-card img,.tpe-story-image img,.tpe-product-image img,.tpe-home-fragrance-photo img,.tpe-quick-view{animation:none;transition:none}}

/* ============================================================
   NOORIKA — PREMIUM HEADER POLISH
   Desktop: logo left, navigation centered, actions right.
   ============================================================ */
.tpe-header{
  grid-template-columns:minmax(145px,1fr) auto minmax(145px,1fr);
  column-gap:clamp(18px,2.4vw,40px);
  padding-left:clamp(28px,5.2vw,88px);
  padding-right:clamp(28px,5.2vw,88px);
}
.tpe-wordmark{
  grid-column:1;
  grid-row:1;
  justify-self:start;
  width:clamp(112px,10vw,138px);
  height:72px;
  padding:0;
  margin:0;
  justify-content:flex-start;
}
.tpe-wordmark img{
  width:100%;
  height:100%;
  object-fit:contain;
  object-position:left center;
}
.tpe-wordmark .wood-wordmark-text{
  font-family:var(--tpe-serif);
  font-size:9px;
  line-height:1.2;
  letter-spacing:.14em;
  text-align:left;
}
.tpe-nav{
  grid-column:2;
  grid-row:1;
  justify-self:center;
  align-self:stretch;
  gap:clamp(20px,2.6vw,42px);
}
.tpe-nav>a,
.tpe-collection-trigger{
  font-family:var(--tpe-sans);
  font-size:12px;
  font-weight:600;
  line-height:1;
  letter-spacing:.015em;
  color:#33271d;
  transition:color .22s ease;
}
.tpe-nav>a:after{
  bottom:19px;
  height:1px;
  background:#b18a53;
}
.tpe-collection-trigger{gap:7px}
.tpe-header-actions{
  grid-column:3;
  grid-row:1;
  justify-self:end;
  gap:clamp(13px,1.5vw,22px);
}
.tpe-header-actions button{
  transition:color .2s ease,transform .2s ease;
}
.tpe-header-actions button:hover{
  color:#a47a43;
  transform:translateY(-1px);
}
@media(max-width:780px){
  .tpe-header{
    grid-template-columns:36px minmax(0,1fr) auto;
    column-gap:8px;
    padding:0 17px;
  }
  .tpe-wordmark{
    grid-column:2;
    grid-row:1;
    justify-self:center;
    width:98px;
    height:60px;
  }
  .tpe-wordmark img{object-position:center}
  .tpe-nav>a,
  .tpe-collection-trigger{
    font-family:var(--tpe-sans);
    font-size:13px;
    font-weight:500;
    letter-spacing:.01em;
  }
  .tpe-header-actions{
    grid-column:3;
    grid-row:1;
    justify-self:end;
  }
}



/* Signature perfume feature: editorial portrait image, ivory background and restrained luxury typography. */
.tpe-home .tpe-signature-perfume-feature {
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  min-height: 650px;
  background: #f8f5ef;
  color: #2f261f;
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-photo {
  min-height: 650px;
  background: #eee4d6;
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-photo img {
  width: 100%;
  height: 100%;
  min-height: 650px;
  object-fit: cover;
  object-position: center 44%;
  opacity: 1;
  transition: transform .8s cubic-bezier(.2,.7,.2,1);
}
.tpe-home .tpe-signature-perfume-feature:hover .tpe-home-fragrance-photo img {
  transform: scale(1.018);
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy {
  padding: clamp(38px, 7vw, 108px);
  background: #f8f5ef;
  color: #2f261f;
}
.tpe-home .tpe-signature-perfume-feature .tpe-eyebrow {
  color: #9b7445;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .2em;
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy h2 {
  max-width: 560px;
  margin: 24px 0 22px;
  color: #30251d;
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: clamp(46px, 5.2vw, 76px);
  font-style: normal;
  font-weight: 500;
  letter-spacing: -.035em;
  line-height: .99;
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy h2 em {
  color: #30251d;
  font-style: normal;
}
.tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy p {
  max-width: 420px;
  margin: 0 0 30px;
  color: #74675a;
  font-size: 14px;
  line-height: 1.9;
}
.tpe-home .tpe-signature-perfume-feature .tpe-button-outline {
  min-height: 52px;
  padding: 0 22px;
  border: 1px solid #9c7548;
  color: #35271d;
  background: transparent;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .13em;
}
.tpe-home .tpe-signature-perfume-feature .tpe-button-outline:hover {
  background: #35271d;
  color: #fffaf2;
}
.tpe-home .tpe-signature-caption {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 42px;
  color: #9a8875;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: .15em;
}
.tpe-home .tpe-signature-caption i {
  display: inline-block;
  width: 30px;
  height: 1px;
  background: #c8b79f;
}
@media (max-width: 780px) {
  .tpe-home .tpe-signature-perfume-feature {
    grid-template-columns: 1fr;
    min-height: 0;
  }
  .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-photo {
    min-height: 0;
    height: min(132vw, 660px);
  }
  .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-photo img {
    min-height: 0;
    height: 100%;
    object-position: center 40%;
  }
  .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy {
    padding: 46px 25px 50px;
  }
  .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy h2 {
    font-size: clamp(45px, 12vw, 64px);
  }
  .tpe-home .tpe-signature-caption {
    margin-top: 30px;
    flex-wrap: wrap;
  }
}

/* Requested update: keep both highlighted homepage sections on a clean white background. */
.tpe-home .tpe-bestsellers,
.tpe-home .tpe-rituals {
  background: #fff !important;
}


@media(max-width:560px){
  .tpe-home .newsletter{padding:48px 24px 52px!important;background:#2a1c13!important}
  .tpe-home .newsletter:before,.tpe-home .newsletter:after{display:none}
  .tpe-home .newsletter form{flex-direction:row!important;gap:0!important;min-height:52px!important;border:0!important;border-bottom:1px solid rgba(240,224,202,.6)!important;background:transparent!important}
  .tpe-home .newsletter form input{width:100%!important;min-height:52px!important;padding:0 4px!important;border:0!important;background:transparent!important;color:#fff8ef!important}
  .tpe-home .newsletter form button{min-width:44px!important;width:44px!important;min-height:44px!important;margin:0!important;padding:0!important;font-size:0!important}
  .tpe-home .newsletter form button svg{width:19px;height:19px}
  .wood-footer{padding:34px 22px 20px!important;background:#f5f0e7}
  .wood-footer-main{grid-template-columns:1fr 1fr!important;gap:22px 18px!important;padding-bottom:28px!important}
  .wood-footer-brand-block{grid-column:1/-1!important;padding-bottom:8px}
  .wood-footer-logo{width:176px!important;height:46px!important}
  .wood-footer-brand-note{margin:10px 0 12px!important}
  .wood-footer-tagline{margin:0 0 16px!important;font:400 13px/1.75 var(--tpe-serif,Georgia,serif)!important;max-width:330px}
  .wood-footer-social{gap:9px!important;margin-top:0!important}
  .wood-footer-social a{width:36px!important;height:36px!important}
  .wood-footer-bottom{padding-top:16px!important;font-size:9px!important;gap:12px!important}
  .wood-footer-legal{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px!important;width:100%}
}

/* Mobile footer — match the supplied reference layout precisely. */
@media (max-width: 560px) {
  .tpe-subscribe-before-footer {
    margin: 0 !important;
    padding: 0 !important;
  }
  .tpe-home .newsletter {
    box-sizing: border-box !important;
    width: 100% !important;
    min-height: 240px !important;
    padding: 42px 19px 39px !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    justify-content: center !important;
    text-align: center !important;
    background: #2a1c13 !important;
    border: 0 !important;
    border-top: 1px solid #eee9e2 !important;
    box-shadow: none !important;
  }
  .tpe-home .newsletter .eyebrow {
    margin: 0 !important;
    color: #8f7a62 !important;
    font-size: 7px !important;
    line-height: 1.5 !important;
    letter-spacing: .24em !important;
  }
  .tpe-home .newsletter h2 {
    margin: 14px 0 8px !important;
    color: #fff8ef !important;
    font-family: Georgia, 'Times New Roman', serif !important;
    font-size: 30px !important;
    font-weight: 400 !important;
    line-height: 1.12 !important;
    letter-spacing: -.04em !important;
  }
  .tpe-home .newsletter p {
    max-width: 290px !important;
    margin: 0 auto 22px !important;
    color: #e0d3c4 !important;
    font-size: 9px !important;
    line-height: 1.75 !important;
  }
  .tpe-home .newsletter form {
    width: 100% !important;
    max-width: none !important;
    min-height: 38px !important;
    margin: 0 !important;
    padding: 0 !important;
    display: flex !important;
    align-items: center !important;
    border: 0 !important;
    border-bottom: 1px solid rgba(240,224,202,.55) !important;
    background: transparent !important;
  }
  .tpe-home .newsletter form input {
    flex: 1 1 auto !important;
    min-width: 0 !important;
    height: 38px !important;
    min-height: 38px !important;
    padding: 0 3px !important;
    border: 0 !important;
    outline: 0 !important;
    color: #fff8ef !important;
    background: transparent !important;
    font-size: 9px !important;
    text-align: left !important;
  }
  .tpe-home .newsletter form input::placeholder {
    color: #d7c8b8 !important;
    opacity: 1 !important;
  }
  .tpe-home .newsletter form button {
    flex: 0 0 28px !important;
    width: 28px !important;
    min-width: 28px !important;
    height: 36px !important;
    min-height: 36px !important;
    padding: 0 !important;
    margin: 0 !important;
    display: grid !important;
    place-items: center !important;
    color: #d5ad72 !important;
    background: transparent !important;
    font-size: 0 !important;
  }
  .tpe-home .newsletter form button svg {
    width: 14px !important;
    height: 14px !important;
  }

  .wood-footer {
    box-sizing: border-box !important;
    width: 100% !important;
    padding: 27px 17px 14px !important;
    background: #f5f0e7 !important;
    color: #34271c !important;
  }
  .wood-footer::before {
    top: 95px !important;
    right: -95px !important;
    width: 300px !important;
    height: 300px !important;
    box-shadow: 0 0 0 28px rgba(177,138,88,.025), 0 0 0 56px rgba(177,138,88,.02) !important;
  }
  .wood-footer-main {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
    gap: 17px 14px !important;
    padding-bottom: 21px !important;
  }
  .wood-footer-brand-block {
    grid-column: 1 / -1 !important;
    padding-bottom: 1px !important;
  }
  .wood-footer-logo {
    width: 92px !important;
    height: 42px !important;
    object-position: left center !important;
  }
  .wood-footer-fallback {
    font-size: 12px !important;
  }
  .wood-footer-brand-note {
    margin: 7px 0 9px !important;
    font-size: 7px !important;
    letter-spacing: .2em !important;
  }
  .wood-footer-brand-note::before {
    width: 22px !important;
  }
  .wood-footer-tagline {
    max-width: 290px !important;
    margin: 0 0 12px !important;
    color: #75685a !important;
    font: 400 12px/1.65 Georgia, 'Times New Roman', serif !important;
  }
  .wood-footer-social {
    gap: 7px !important;
    margin-top: 0 !important;
  }
  .wood-footer-social a {
    width: 29px !important;
    height: 29px !important;
  }
  .wood-footer-social a svg {
    width: 14px !important;
    height: 14px !important;
  }
  .wood-footer-column {
    gap: 10px !important;
  }
  .wood-footer-column .wood-footer-accordion-trigger {
    min-height: 26px !important;
    padding: 0 0 8px !important;
    border-bottom: 1px solid rgba(117,104,90,.2) !important;
    font-size: 7px !important;
    line-height: 1.4 !important;
    letter-spacing: .19em !important;
  }
  .wood-footer-accordion-icon {
    width: 12px !important;
    height: 12px !important;
  }
  .wood-footer-column > a {
    font-size: 10px !important;
    line-height: 1.5 !important;
  }
  .wood-footer-column.is-expanded {
    gap: 9px !important;
  }
  .wood-footer-bottom {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 10px !important;
    padding-top: 12px !important;
    border-top: 1px solid rgba(117,104,90,.22) !important;
    color: #817466 !important;
    font-size: 7px !important;
    line-height: 1.6 !important;
    letter-spacing: .02em !important;
  }
  .wood-footer-legal {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 0 !important;
    width: 100% !important;
    font-size: 13px !important;
    border-top: 1px solid rgba(222,205,188,.16) !important;
  }
  .wood-footer-legal a {
    display: flex !important;
    align-items: center !important;
    min-height: 82px !important;
    padding: 0 12px 0 0 !important;
    border-bottom: 1px solid rgba(222,205,188,.12) !important;
    color: #b8aaa0 !important;
    font-size: 13px !important;
    line-height: 1.4 !important;
  }
  .wood-footer-legal a:nth-child(even) {
    padding-left: 16px !important;
    border-left: 1px solid rgba(222,205,188,.12) !important;
  }
  .wood-footer-legal a + a::before { display: none !important; }
}

/* Final responsive corrections: match the supplied mobile reference and extend the desktop divider edge-to-edge. */
.wood-footer-bottom {
  position: relative !important;
  border-top: 0 !important;
}
.wood-footer-bottom::before {
  content: "" !important;
  position: absolute !important;
  top: 0 !important;
  left: calc((100% - 100vw) / 2) !important;
  width: 100vw !important;
  border-top: 1px solid rgba(222,205,188,.16) !important;
}
@media (max-width: 560px) {
  .wood-footer,
  .tpe-home + .wood-footer {
    box-sizing: border-box !important;
    width: 100% !important;
    padding: 0 28px 26px !important;
    background: #291e19 !important;
    color: #f7f0e7 !important;
  }
  .wood-footer-main {
    display: flex !important;
    flex-direction: column !important;
    gap: 0 !important;
    padding: 0 !important;
  }
  .wood-footer-brand-block { display: none !important; }
  .wood-footer-column {
    display: flex !important;
    width: 100% !important;
    gap: 0 !important;
    border-bottom: 1px solid rgba(222,205,188,.16) !important;
  }
  .wood-footer-column .wood-footer-accordion-trigger {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    width: 100% !important;
    min-height: 88px !important;
    padding: 0 !important;
    margin: 0 !important;
    border: 0 !important;
    color: #f7f0e7 !important;
    font: 400 28px/1.2 Arial, sans-serif !important;
    letter-spacing: -.03em !important;
    text-transform: none !important;
  }
  .wood-footer-accordion-icon {
    display: block !important;
    width: 18px !important;
    height: 18px !important;
    color: #b8aaa0 !important;
  }
  .wood-footer-column:not(.is-expanded) > a,
  .wood-footer-column:not(.is-expanded) > .wood-footer-contact-row { display: none !important; }
  .wood-footer-column > a {
    padding: 0 0 17px !important;
    font-size: 14px !important;
    line-height: 1.55 !important;
    color: #b8aaa0 !important;
  }
  .wood-footer-column.is-expanded { gap: 0 !important; }
  .wood-footer-contact {
    display: flex !important;
    flex-direction: column !important;
    gap: 0 !important;
    border: 0 !important;
    padding: 0 !important;
  }
  .wood-footer-contact .wood-footer-accordion-trigger { margin: 0 !important; }
  .wood-footer-contact .wood-footer-contact-row {
    display: flex !important;
    align-items: flex-start !important;
    gap: 22px !important;
    padding: 0 0 26px !important;
    color: #b8aaa0 !important;
    font-size: 15px !important;
    line-height: 1.55 !important;
    overflow-wrap: anywhere !important;
  }
  .wood-footer-contact .wood-footer-contact-row svg {
    flex: 0 0 25px !important;
    width: 25px !important;
    height: 25px !important;
    margin-top: 0 !important;
    color: #d8cbbd !important;
  }
  .wood-footer-contact .wood-footer-contact-row a { color: #b8aaa0 !important; font-size: 15px !important; }
  .wood-footer-bottom {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 18px !important;
    margin-top: 0 !important;
    padding: 28px 0 0 !important;
    border-top: 0 !important;
    color: #9d8f85 !important;
    font-size: 12px !important;
    line-height: 1.7 !important;
  }
  .wood-footer-bottom::before {
    left: 0 !important;
    width: 100% !important;
    border-color: rgba(222,205,188,.16) !important;
  }
  .wood-footer-bottom > span {
    order: 2 !important;
  }
  .wood-footer-legal {
    order: 1 !important;
  }
  .wood-footer-legal {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    width: 100% !important;
    gap: 0 !important;
    border-top: 1px solid rgba(222,205,188,.16) !important;
  }
  .wood-footer-legal a {
    display: flex !important;
    align-items: center !important;
    min-height: 82px !important;
    padding: 0 12px 0 0 !important;
    border-bottom: 1px solid rgba(222,205,188,.12) !important;
    color: #b8aaa0 !important;
    font-size: 14px !important;
    line-height: 1.4 !important;
  }
  .wood-footer-legal a:nth-child(even) { padding-left: 16px !important; border-left: 1px solid rgba(222,205,188,.12) !important; }
  .wood-footer-legal a + a::before { display: none !important; }
}
/* =========================================
   NOORIKA PREMIUM MOBILE TYPOGRAPHY FIX
   Scoped to the footer. Desktop remains unchanged.
   ========================================= */
@media (max-width: 600px) {
  .wood-footer .wood-footer-column .wood-footer-accordion-trigger {
    font-size: 19px !important;
    line-height: 1.35 !important;
    min-height: 60px !important;
    letter-spacing: 0 !important;
    font-family: Georgia, "Times New Roman", serif !important;
  }

  .wood-footer .wood-footer-contact .wood-footer-contact-row {
    font-size: 13px !important;
    line-height: 1.65 !important;
    gap: 14px !important;
    padding-bottom: 19px !important;
    letter-spacing: 0 !important;
  }

  .wood-footer .wood-footer-contact .wood-footer-contact-row a {
    font-size: 13px !important;
    line-height: 1.65 !important;
  }

  .wood-footer .wood-footer-contact .wood-footer-contact-row svg {
    width: 20px !important;
    height: 20px !important;
    flex: 0 0 20px !important;
  }

  .wood-footer .wood-footer-legal a {
    font-size: 12px !important;
    line-height: 1.5 !important;
    min-height: 66px !important;
    letter-spacing: 0 !important;
  }

  .wood-footer .wood-footer-bottom {
    font-size: 10px !important;
    line-height: 1.6 !important;
    gap: 14px !important;
    padding-top: 21px !important;
  }

  .wood-footer .wood-footer-tagline {
    font-size: 12px !important;
    line-height: 1.7 !important;
  }

  .wood-footer .wood-footer-column > a {
    font-size: 12px !important;
    line-height: 1.65 !important;
  }
}

@media (max-width: 380px) {
  .wood-footer .wood-footer-contact .wood-footer-contact-row,
  .wood-footer .wood-footer-contact .wood-footer-contact-row a {
    font-size: 12.5px !important;
  }

  .wood-footer .wood-footer-legal a {
    font-size: 11.5px !important;
  }
}

/* Product detail page: clean white canvas and stable cached image layout */
body:has(.product-detail-page) { background: #ffffff !important; }
.product-detail-page .detail-image { min-height: 320px; overflow: hidden; }
.product-detail-page .detail-image .store-product-image-frame,
.product-detail-page .detail-image .store-product-image-fallback { min-height: 320px; }
.product-detail-page .detail-image .store-product-image-frame > img { min-height: 320px; }
.product-detail-page .detail-image .store-product-image-placeholder { position: absolute; inset: 0; }
.product-detail-page .detail > div:first-child { min-width: 0; }
.product-detail-page,
.product-detail-page.page,
.product-detail-page .wrap,
.product-detail-page .breadcrumbs,
.product-detail-page .detail,
.product-detail-page .detail-copy,
.product-detail-page .detail-image,
.product-detail-page .detail-image img {
  background-color: #ffffff !important;
}

`;

// ============================================================
// APP ROOT
// ============================================================

export default function AppRoot() {
  return (
    <>
      <style data-woodistry-styles>{NOORIKA_CSS}</style>
      <style data-woodistry-footer-styles>{NOORIKA_FOOTER_CSS}</style>
      <style data-perfume-essence-styles>{PERFUME_ESSENCE_CSS}</style>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>

      <style data-premium-mobile-responsive>{`
        /* Premium responsive polish: applies only to the customer-facing storefront. */
        *, *::before, *::after { box-sizing: border-box; }
        /* Desktop hero fills the remaining viewport below the sticky site header,
           removing the awkward paper-colour strip under the banner. */
        @media (min-width: 1001px) {
          .tpe-hero {
            height: clamp(680px, calc(100svh - 80px), 860px) !important;
            min-height: 0 !important;
            margin-bottom: 0 !important;
          }
          .tpe-home { padding-bottom: 0 !important; }
        }
        img, video { max-width: 100%; }
        html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
        body { overflow-x: clip; }
        button, input, select, textarea { font: inherit; }
        .tpe-home, .wood-shop-page, .wood-products-content, .wood-blog-section, .blog-section {
          min-width: 0;
          max-width: 100%;
        }
        .tpe-home h1, .tpe-home h2, .tpe-home h3,
        .wood-shop-page h1, .wood-products-content h1,
        .wood-blog-section h1, .blog-section h1 {
          overflow-wrap: anywhere;
          text-wrap: balance;
        }

        @media (max-width: 900px) {
          .tpe-section-pad { padding-left: clamp(20px, 5vw, 42px) !important; padding-right: clamp(20px, 5vw, 42px) !important; }
          .tpe-section-heading { gap: 18px !important; align-items: flex-start !important; }
          .tpe-section-heading h2 { font-size: clamp(30px, 5.4vw, 48px) !important; line-height: 1.12 !important; }
          .tpe-hero-content { width: min(100% - 40px, 650px) !important; }
          .tpe-hero-content h1 { font-size: clamp(42px, 7.2vw, 76px) !important; line-height: 1.02 !important; }
          .tpe-category-grid { gap: 14px !important; }
          .tpe-story-band { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
          .tpe-story-copy h2 { font-size: clamp(34px, 5vw, 52px) !important; line-height: 1.08 !important; }
          .tpe-home-fragrance { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
          .tpe-rituals { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
          .tpe-service-strip { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .wood-shop-grid, .wood-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        }

        @media (max-width: 760px) {
          .tpe-announcement { min-height: 28px !important; height: auto !important; padding: 7px 12px !important; font-size: 8px !important; line-height: 1.4 !important; letter-spacing: .08em !important; text-align: center !important; }
          .tpe-announcement-right { display: none !important; }
          .tpe-header { min-height: 64px !important; padding: 8px 16px !important; display: grid !important; grid-template-columns: 40px minmax(0, 1fr) 88px !important; gap: 8px !important; }
          .tpe-wordmark { justify-self: center !important; max-width: 100% !important; }
          .tpe-wordmark img { max-width: 100% !important; }
          .tpe-header-actions { display: flex !important; justify-content: flex-end !important; gap: 12px !important; }
          .tpe-header-actions button { min-width: 28px !important; min-height: 38px !important; padding: 4px !important; }
          .tpe-nav { max-height: calc(100dvh - 92px) !important; overflow-y: auto !important; overscroll-behavior: contain !important; }
          .tpe-search-panel { padding: 14px 16px !important; gap: 10px !important; }
          .tpe-search-panel input { min-width: 0 !important; font-size: 16px !important; }
          .tpe-hero { min-height: min(690px, calc(100svh - 90px)) !important; min-height: clamp(500px, 78svh, 690px) !important; }
          .tpe-hero-content { width: auto !important; max-width: 100% !important; margin: 0 !important; padding: 48px 24px 82px !important; }
          .tpe-hero-content h1 { max-width: 12ch !important; font-size: clamp(42px, 10vw, 68px) !important; line-height: .99 !important; letter-spacing: -.045em !important; }
          .tpe-hero-content p { max-width: 34ch !important; font-size: clamp(13px, 3.5vw, 15px) !important; line-height: 1.75 !important; }
          .tpe-hero-content .tpe-eyebrow { font-size: 9px !important; line-height: 1.6 !important; letter-spacing: .16em !important; }
          .tpe-hero-controls { right: 20px !important; bottom: 20px !important; left: 20px !important; }
          .tpe-categories, .tpe-bestsellers, .tpe-rituals { padding-top: 54px !important; padding-bottom: 54px !important; }
          .tpe-section-heading { display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 14px !important; margin-bottom: 24px !important; }
          .tpe-section-heading h2 { max-width: 13ch !important; font-size: clamp(31px, 8vw, 44px) !important; line-height: 1.08 !important; letter-spacing: -.035em !important; }
          .tpe-section-heading p { max-width: 42ch !important; font-size: 13px !important; line-height: 1.75 !important; }
          /* Premium mobile category cards: two small cards above, Perfumes full-width below. */
          .tpe-categories { padding-left: 16px !important; padding-right: 16px !important; }
          .tpe-category-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            grid-template-areas: "air diffuser" "perfumes perfumes" !important;
            gap: 12px !important;
            align-items: stretch !important;
          }
          .tpe-category-card {
            display: flex !important;
            flex-direction: column !important;
            min-width: 0 !important;
            min-height: 0 !important;
            height: auto !important;
            aspect-ratio: auto !important;
            margin: 0 !important;
            overflow: hidden !important;
            color: #34251d !important;
            background: #fff !important;
            border: 1px solid #e6ddd1 !important;
            border-radius: 9px !important;
            box-shadow: 0 3px 12px rgba(52, 37, 29, .045) !important;
          }
          .tpe-category-1 { grid-area: perfumes !important; order: 3 !important; }
          .tpe-category-2 { grid-area: air !important; order: 1 !important; }
          .tpe-category-3 { grid-area: diffuser !important; order: 2 !important; }
          .tpe-category-card img,
          .tpe-category-card .tpe-category-image-placeholder {
            position: relative !important;
            inset: auto !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
            aspect-ratio: 1.02 / 1 !important;
            object-fit: cover !important;
            flex: 0 0 auto !important;
            background: #eee5da !important;
          }
          .tpe-category-1 img { aspect-ratio: 1.9 / 1 !important; }
          .tpe-category-shade { display: none !important; }
          .tpe-category-copy {
            position: relative !important;
            inset: auto !important;
            display: flex !important;
            align-items: flex-start !important;
            gap: 5px !important;
            padding: 12px 12px 13px !important;
            background: #fff !important;
            color: #34251d !important;
          }
          .tpe-category-copy small { color: #9a7448 !important; }
          .tpe-category-copy strong {
            margin: 0 !important;
            font: 500 clamp(15px, 4vw, 19px)/1.2 var(--tpe-serif) !important;
            color: #34251d !important;
          }
          .tpe-category-copy em {
            display: block !important;
            font-size: 11px !important;
            line-height: 1.45 !important;
            font-style: normal !important;
            color: #786b5e !important;
          }
          .tpe-category-copy b {
            display: flex !important;
            align-items: center !important;
            gap: 7px !important;
            margin-top: 5px !important;
            padding-bottom: 4px !important;
            color: #7f5e3b !important;
            border-bottom: 1px solid #d8c3a6 !important;
            font-size: 8px !important;
            letter-spacing: .13em !important;
          }
          .tpe-story-band { display: grid !important; grid-template-columns: minmax(0, 1fr) !important; }
          .tpe-story-image, .tpe-story-image img { min-height: 300px !important; max-height: 420px !important; }
          .tpe-story-copy { padding: 38px 24px !important; }
          .tpe-story-copy h2 { margin-top: 14px !important; font-size: clamp(36px, 9vw, 48px) !important; line-height: 1.05 !important; }
          .tpe-story-copy p { font-size: 14px !important; line-height: 1.8 !important; }
          .tpe-bestsellers .tpe-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 20px 12px !important; }
          .tpe-bestsellers .tpe-product-info { display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 8px !important; padding-top: 11px !important; }
          .tpe-bestsellers .tpe-product-info > div { gap: 5px !important; }
          .tpe-bestsellers .tpe-product-info > div > span { font-size: 9px !important; letter-spacing: .1em !important; }
          .tpe-bestsellers .tpe-product-info > div > a { font-size: 13px !important; line-height: 1.45 !important; }
          .tpe-bestsellers .tpe-product-info > strong { font-size: 13px !important; }
          .tpe-home-fragrance, .tpe-rituals { display: grid !important; grid-template-columns: minmax(0, 1fr) !important; }
          .tpe-home-fragrance-photo { min-height: 320px !important; }
          .tpe-home-fragrance-copy { padding: 38px 24px !important; }
          .tpe-home-fragrance-copy h2, .tpe-ritual-copy h2 { font-size: clamp(36px, 9vw, 48px) !important; line-height: 1.06 !important; }
          .tpe-home-fragrance-copy p, .tpe-ritual-copy p { font-size: 14px !important; line-height: 1.8 !important; }
          .tpe-signature-caption { flex-wrap: wrap !important; gap: 8px !important; font-size: 8px !important; }
          .tpe-ritual-visual { min-height: 330px !important; }
          .tpe-ritual-note { margin-top: 16px !important; padding: 18px 0 0 !important; }
          .tpe-service-strip { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 0 !important; padding: 12px 16px !important; }
          .tpe-service-strip > div { min-width: 0 !important; padding: 15px 8px !important; gap: 9px !important; }
          .tpe-service-strip svg { width: 19px !important; height: 19px !important; flex: 0 0 19px !important; }
          .tpe-service-strip strong { font-size: 11px !important; line-height: 1.35 !important; }
          .tpe-service-strip small { font-size: 9px !important; line-height: 1.5 !important; }
          .wood-shop-page, .wood-products-content { padding-left: 18px !important; padding-right: 18px !important; }
          .wood-shop-title { display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 12px !important; }
          .wood-shop-title h1, .wood-products-content h1 { font-size: clamp(36px, 9vw, 52px) !important; line-height: 1.05 !important; }
          .wood-shop-filters { flex-wrap: wrap !important; gap: 10px !important; }
          .wood-shop-filters > * { max-width: 100% !important; }
          .wood-shop-grid, .wood-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 22px 12px !important; }
          .wood-shop-product-name, .wood-home-product-name { font-size: 13px !important; line-height: 1.45 !important; overflow-wrap: anywhere !important; }
          .wood-shop-product-price, .wood-home-product-price { font-size: 13px !important; }
          .wood-shop-product-description { font-size: 12px !important; line-height: 1.6 !important; }
          .wood-shop-product-add { min-height: 42px !important; }
          .wood-blog-section, .blog-section { padding-left: 20px !important; padding-right: 20px !important; }
          .wood-blog-section h1, .blog-section h1 { font-size: clamp(34px, 9vw, 48px) !important; line-height: 1.08 !important; }
          .wood-blog-section p, .blog-section p { font-size: 14px !important; line-height: 1.75 !important; }
          .wood-footer, .tpe-home + .wood-footer { width: 100% !important; max-width: 100% !important; }
        }

        @media (max-width: 420px) {
          .tpe-header { grid-template-columns: 34px minmax(0, 1fr) 78px !important; padding-inline: 11px !important; }
          .tpe-wordmark img { max-width: 116px !important; height: auto !important; }
          .tpe-header-actions { gap: 7px !important; }
          .tpe-header-actions button svg { width: 18px !important; height: 18px !important; }
          .tpe-hero-content { padding: 42px 20px 78px !important; }
          .tpe-hero-content h1 { font-size: clamp(38px, 10vw, 48px) !important; }
          .tpe-section-pad { padding-left: 18px !important; padding-right: 18px !important; }
          .tpe-category-card { min-height: 300px !important; }
          .tpe-bestsellers .tpe-product-grid, .wood-shop-grid, .wood-product-grid { gap: 18px 10px !important; }
          .wood-footer { padding-left: 22px !important; padding-right: 22px !important; }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
        }

        /* Premium mobile category layout: two compact cards, then one full-width card */
        @media (max-width: 600px) {
          .tpe-categories { padding-top: 42px !important; padding-bottom: 48px !important; }
          .tpe-section-heading { gap: 12px !important; margin-bottom: 22px !important; }
          .tpe-section-heading h2 { max-width: 540px; font-size: clamp(32px, 8.2vw, 42px) !important; line-height: 1.06 !important; letter-spacing: -.045em; }
          .tpe-section-heading > p { max-width: 440px; line-height: 1.7 !important; }
          .tpe-category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 12px !important; align-items: stretch; }
          .tpe-category-card,
          .tpe-category-1,
          .tpe-category-2,
          .tpe-category-3 {
            display: flex !important;
            flex-direction: column !important;
            grid-column: auto !important;
            align-self: stretch;
            height: auto !important;
            min-height: 0 !important;
            margin-top: 0 !important;
            overflow: hidden;
            border: 1px solid #ded6cc;
            border-radius: 10px;
            background: #fff;
            color: #30251d;
            box-shadow: 0 2px 8px rgba(44, 31, 20, .035);
          }
          .tpe-category-card img {
            position: relative !important;
            inset: auto !important;
            display: block;
            width: 100% !important;
            height: auto !important;
            aspect-ratio: .84 / 1;
            object-fit: cover;
            object-position: center;
            transform: none !important;
          }
          .tpe-category-shade { display: none !important; }
          .tpe-category-copy {
            position: relative !important;
            inset: auto !important;
            display: flex;
            flex: 1;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between;
            gap: 6px;
            min-height: 62px;
            padding: 13px 11px !important;
            background: #fff;
            color: #30251d;
          }
          .tpe-category-copy strong {
            display: block;
            margin: 0 !important;
            color: #30251d;
            font-family: var(--tpe-sans, Arial, sans-serif);
            font-size: clamp(14px, 3.8vw, 19px) !important;
            font-weight: 400;
            line-height: 1.2;
            letter-spacing: -.025em;
          }
          .tpe-category-copy strong::after {
            content: "↗";
            display: inline-block;
            margin-left: 8px;
            font-family: Arial, sans-serif;
            font-size: .9em;
            font-weight: 400;
          }
          .tpe-category-copy em,
          .tpe-category-copy b { display: none !important; }
          .tpe-category-3 { grid-column: 1 / -1 !important; }
          .tpe-category-3 img {
            aspect-ratio: 1.9 / 1;
            object-position: center 48%;
          }
          .tpe-category-3 .tpe-category-copy {
            min-height: 66px;
            padding: 15px 17px !important;
          }
          .tpe-category-3 .tpe-category-copy strong { font-size: clamp(17px, 4.5vw, 21px) !important; }
        }
        @media (max-width: 360px) {
          .tpe-category-grid { gap: 8px !important; }
          .tpe-category-copy { padding: 11px 8px !important; }
          .tpe-category-copy strong { font-size: 13px !important; }
          .tpe-category-copy strong::after { margin-left: 4px; }
        }
        /* Mobile editorial sections: align their outer edges with the category section. */
        @media (max-width: 780px) {
          .tpe-home .tpe-story-band,
          .tpe-home .tpe-signature-perfume-feature,
          .tpe-home .tpe-rituals {
            width: auto !important;
            margin-left: 20px !important;
            margin-right: 20px !important;
            box-sizing: border-box !important;
            overflow: hidden;
            border-radius: 3px;
          }
          .tpe-home .tpe-story-band { grid-template-columns: minmax(0, 1fr) !important; }
          .tpe-home .tpe-story-image { width: 100%; min-width: 0; }
          .tpe-home .tpe-story-copy { min-width: 0; padding: 32px 20px 38px !important; }
          .tpe-home .tpe-story-copy h2 { font-size: clamp(34px, 8vw, 43px) !important; line-height: 1.08; }
          .tpe-home .tpe-signature-perfume-feature { grid-template-columns: minmax(0, 1fr) !important; }
          .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-photo { width: 100%; min-width: 0; }
          .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy { min-width: 0; padding: 32px 20px 36px !important; }
          .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy h2 { font-size: clamp(34px, 8vw, 43px) !important; line-height: 1.08; }
          .tpe-home .tpe-rituals { padding: 28px 20px !important; }
          .tpe-home .tpe-ritual-visual { width: 100%; min-width: 0; }
        }
        @media (max-width: 380px) {
          .tpe-home .tpe-story-band,
          .tpe-home .tpe-signature-perfume-feature,
          .tpe-home .tpe-rituals { margin-left: 14px !important; margin-right: 14px !important; }
          .tpe-home .tpe-story-copy,
          .tpe-home .tpe-signature-perfume-feature .tpe-home-fragrance-copy { padding-left: 16px !important; padding-right: 16px !important; }
        }

        /* Final colour correction: only the subscribe/newsletter section changes.
           Keep it softly warm off-white to blend with the hero; footer is untouched. */
        .tpe-home .newsletter {
          background: #fbfaf6 !important;
          background-color: #fbfaf6 !important;
          color: #33271f !important;
          border-top: 1px solid #eee9e2 !important;
          box-shadow: none !important;
        }
        .tpe-home .newsletter h2 { color: #33271f !important; }
        .tpe-home .newsletter p { color: #817568 !important; }
        .tpe-home .newsletter form {
          background: transparent !important;
          border-color: #ded2c2 !important;
        }
        .tpe-home .newsletter form input { color: #33271f !important; }
        .tpe-home .newsletter form input::placeholder { color: #817568 !important; }
        .tpe-home .newsletter form button { color: #8f6d45 !important; }
        .tpe-home .newsletter form button:hover { color: #6e4f2e !important; }
        @media (max-width: 560px) {
          .tpe-home .newsletter {
            background: #fbfaf6 !important;
            background-color: #fbfaf6 !important;
            border-top: 1px solid #eee9e2 !important;
          }
        }

        /* ==========================================================
           NOORIKA RESPONSIVE FINISH
           Covers header, menus, product cards, cart, wishlist,
           login/account, forms, checkout, footer and content pages.
           ========================================================== */
        *, *::before, *::after { box-sizing: border-box; }
        html { -webkit-text-size-adjust: 100%; }
        body { overflow-x: hidden; }
        img, video, canvas, svg { max-width: 100%; }
        button, input, select, textarea { font: inherit; }
        button, a { -webkit-tap-highlight-color: transparent; }
        .noorika-header, header { max-width: 100%; }
        .noorika-mainbar { min-width: 0; }
        .noorika-primary-links { min-width: 0; }
        .noorika-actions { min-width: 0; }
        .noorika-collection-panel { max-height: min(75vh, 620px); overflow-y: auto; }
        .noorika-search-panel { max-width: calc(100vw - 28px); }
        .product-card, .wood-shop-product-card, .nk-category,
        .nk-collection, .nk-review, .noorika-newsletter,
        .noorika-footer, .cart-page, .wishlist-page { min-width: 0; }
        .product-image img, .product-image-link img,
        .wood-shop-product-media img { max-width: 100%; }
        .product-copy, .product-bottom-row, .price { min-width: 0; }
        .product-title-link, .product-title-link h3 { overflow-wrap: anywhere; }
        .nk-product-grid, .wood-shop-grid { min-width: 0; }
        .noorika-home, .noorika-home main, main { width: 100%; max-width: 100%; }
        .noorika-home section { max-width: 100%; }
        .noorika-home input, .noorika-home textarea,
        .noorika-home select { max-width: 100%; }
        .noorika-home button, .noorika-home a { touch-action: manipulation; }

        @media (max-width: 1024px) {
          .nk-product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
          .nk-collection-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .nk-service { padding-left: 24px !important; padding-right: 24px !important; }
          .noorika-collection-panel { padding-left: 28px !important; padding-right: 28px !important; }
        }

        @media (max-width: 760px) {
          .noorika-announcement { min-height: 28px; height: auto !important; padding: 7px 12px !important; line-height: 1.35 !important; }
          .noorika-mainbar { height: 64px !important; padding: 0 12px !important; gap: 8px !important; }
          .noorika-brand img { width: clamp(104px, 30vw, 132px) !important; height: 43px !important; }
          .noorika-actions { gap: 3px !important; }
          .noorika-actions button { width: 30px !important; height: 36px !important; }
          .noorika-actions button svg { width: 17px; height: 17px; }
          .noorika-mobile-trigger { width: 34px !important; height: 34px !important; }
          .noorika-collection-panel { position: absolute !important; left: 0 !important; right: 0 !important; top: 100% !important; width: 100% !important; max-height: calc(100dvh - 100px) !important; overflow-y: auto !important; padding: 14px 18px !important; grid-template-columns: 1fr !important; gap: 4px !important; }
          .noorika-collection-links { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 4px 16px !important; }
          .noorika-collection-links a { font-size: 13px !important; }
          .noorika-search-panel { position: absolute !important; left: 12px !important; right: 12px !important; top: 100% !important; width: auto !important; max-width: none !important; gap: 8px !important; padding: 12px !important; }
          .noorika-search-panel input { width: 100%; min-width: 0; font-size: 16px !important; }
          .nk-hero { min-height: 440px !important; height: min(76svh, 560px) !important; }
          .nk-hero-copy { left: 22px !important; right: 22px !important; max-width: min(82%, 360px) !important; }
          .nk-hero h1 { font-size: clamp(42px, 11vw, 58px) !important; overflow-wrap: anywhere; }
          .nk-categories { padding: 14px 12px 20px !important; }
          .nk-category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px !important; }
          .nk-service { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 16px 10px !important; }
          .nk-section { padding: 42px 14px !important; }
          .nk-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 11px !important; }
          .nk-product-grid .product-copy { padding: 9px !important; }
          .nk-product-grid .product-description { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
          .nk-product-grid .product-bottom-row { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
          .nk-product-grid .add { width: 100% !important; min-height: 38px !important; }
          .nk-sale { margin: 0 12px !important; }
          .nk-collection-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .nk-story { grid-template-columns: minmax(0, 1fr) !important; }
          .nk-story-image, .nk-story-image img { width: 100%; min-height: 280px !important; height: 280px !important; }
          .nk-story-copy { min-width: 0; padding: 32px 22px !important; }
          .nk-review-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .noorika-newsletter { padding: 42px 18px !important; }
          .noorika-newsletter form { width: 100% !important; max-width: 520px; }
          .noorika-newsletter input { min-width: 0 !important; width: 100% !important; }
          .noorika-footer, footer { width: 100%; }
          .noorika-footer * { max-width: 100%; }
          .noorika-footer a { overflow-wrap: anywhere; }
        }

        @media (max-width: 420px) {
          .noorika-mainbar { grid-template-columns: 34px minmax(0, 1fr) auto !important; padding: 0 9px !important; gap: 5px !important; }
          .noorika-brand img { width: 105px !important; }
          .noorika-actions { gap: 0 !important; }
          .noorika-actions button { width: 27px !important; }
          .noorika-actions button svg { width: 16px; height: 16px; }
          .nk-hero { min-height: 420px !important; }
          .nk-hero-copy { left: 17px !important; right: 17px !important; }
          .nk-arrow { width: 31px !important; height: 31px !important; }
          .nk-category strong { font-size: 14px !important; }
          .nk-product-grid { gap: 8px !important; }
          .nk-product-grid .product-copy { padding: 7px !important; }
          .nk-product-grid .product-title-link h3 { font-size: 11px !important; }
          .nk-product-grid .price strong { font-size: 12px !important; }
          .nk-product-grid .add { font-size: 10px !important; padding: 0 6px !important; }
        }

        @media (max-width: 360px) {
          .noorika-actions button { width: 25px !important; }
          .noorika-brand img { width: 96px !important; }
          .nk-product-grid .product-description,
          .nk-product-grid .rating { display: none !important; }
        }

        /* Respect reduced-motion accessibility settings. */
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
        }

      `}</style>
    </>
  )


}