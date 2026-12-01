import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Download, Eye, EyeOff, LoaderCircle, Pencil, Play, Plus, RefreshCw, Search, Trash2, Upload, Video } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import AdminMediaPicker, { AdminMediaMultiPicker } from './AdminMediaPicker.jsx'
import AdminContentCard from './AdminContentCard.jsx'
import {
  eventCategoryImages,
  legacyEventCategoryImages,
  legacyServiceImages,
  serviceImages,
} from '../services/defaultImageAssets.js'
import {
  additionalServices as defaultAdditionalServices,
  cateringOptions as defaultCateringOptions,
  eventTypes as defaultEventTypes,
  foodCategories as defaultFoodCategories,
  foodItems as defaultFoodItems,
} from '../data/customizationData.js'
import galleryLeftPortrait from '../assets/gallery/gallery-left-portrait.webp'
import gardenDiningSetup from '../assets/gallery/garden-dining-setup.webp'
import galleryNightCateringEvent from '../assets/gallery/gallery-night-catering-event.webp'
import galleryRightLandscape from '../assets/gallery/gallery-right-landscape.webp'
import galleryRightPortrait from '../assets/gallery/gallery-right-portrait.webp'
import gardenCateringSetup from '../assets/gallery/garden-catering-setup.webp'

const DEFAULT_HOME_GALLERY_MEDIA = [
  {
    title: 'Plated Entrée & Table Setting',
    alt: 'Plated entrée with vegetables on an elegantly set table with flowers',
    altText: 'Plated entrée with vegetables on an elegantly set table with flowers',
    description: 'Plated entrée with vegetables on an elegantly set table with flowers',
    url: galleryLeftPortrait,
    filename: 'gallery-left-portrait.webp',
    mimeType: 'image/webp',
    size: 149162,
    galleryPlacements: ['home-gallery'],
    isPublished: true,
    displayOrder: 0,
  },
  {
    title: 'Garden Dining Table',
    alt: 'Garden dining table with white flowers, green foliage, and string lights',
    altText: 'Garden dining table with white flowers, green foliage, and string lights',
    description: 'Garden dining table with white flowers, green foliage, and string lights',
    url: gardenDiningSetup,
    filename: 'garden-dining-setup.webp',
    mimeType: 'image/webp',
    size: 130220,
    galleryPlacements: ['home-gallery'],
    isPublished: true,
    displayOrder: 1,
  },
  {
    title: 'Evening Catering Celebration',
    alt: 'Outdoor evening catering event with string lights, dining tables, candlelit lanterns, and a buffet tent',
    altText: 'Outdoor evening catering event with string lights, dining tables, candlelit lanterns, and a buffet tent',
    description: 'Outdoor evening catering event with string lights, dining tables, candlelit lanterns, and a buffet tent',
    url: galleryNightCateringEvent,
    filename: 'gallery-night-catering-event.webp',
    mimeType: 'image/webp',
    size: 183062,
    galleryPlacements: ['home-gallery'],
    isPublished: true,
    displayOrder: 2,
  },
  {
    title: 'Chandelier Reception Banquet',
    alt: 'Banquet table with floral centerpiece in a chandelier-lit reception hall',
    altText: 'Banquet table with floral centerpiece in a chandelier-lit reception hall',
    description: 'Banquet table with floral centerpiece in a chandelier-lit reception hall',
    url: galleryRightLandscape,
    filename: 'gallery-right-landscape.webp',
    mimeType: 'image/webp',
    size: 137600,
    galleryPlacements: ['home-gallery'],
    isPublished: true,
    displayOrder: 3,
  },
  {
    title: 'Outdoor Wedding Reception',
    alt: 'Outdoor wedding reception table beneath string lights and a floral arch',
    altText: 'Outdoor wedding reception table beneath string lights and a floral arch',
    description: 'Outdoor wedding reception table beneath string lights and a floral arch',
    url: galleryRightPortrait,
    filename: 'gallery-right-portrait.webp',
    mimeType: 'image/webp',
    size: 196596,
    galleryPlacements: ['home-gallery'],
    isPublished: true,
    displayOrder: 4,
  },
]

const DEFAULT_EVENTS_GALLERY_MEDIA = [
  {
    title: 'Wedding Reception Celebration',
    alt: 'Wedding reception dining setup with floral arrangements and warm lighting',
    altText: 'Wedding reception dining setup with floral arrangements and warm lighting',
    description: 'Wedding reception dining setup with floral arrangements and warm lighting',
    url: '/images/event-categories/weddings.webp',
    filename: 'weddings.webp',
    mimeType: 'image/webp',
    size: 106000,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
    displayOrder: 0,
  },
  {
    title: 'Corporate Banquet Dining',
    alt: 'Corporate banquet dining hall with elegant gold and white table settings',
    altText: 'Corporate banquet dining hall with elegant gold and white table settings',
    description: 'Corporate banquet dining hall with elegant gold and white table settings',
    url: '/images/event-categories/corporate-events.webp',
    filename: 'corporate-events.webp',
    mimeType: 'image/webp',
    size: 102000,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
    displayOrder: 1,
  },
  {
    title: 'Private Dining Canapés',
    alt: 'Artisan canapés and starters prepared for private gatherings',
    altText: 'Artisan canapés and starters prepared for private gatherings',
    description: 'Artisan canapés and starters prepared for private gatherings',
    url: '/images/event-categories/private-events.jpg',
    filename: 'private-events.jpg',
    mimeType: 'image/jpeg',
    size: 98000,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
    displayOrder: 2,
  },
  {
    title: 'Birthday Celebration Spread',
    alt: 'Colorful birthday celebration buffet and dessert display',
    altText: 'Colorful birthday celebration buffet and dessert display',
    description: 'Colorful birthday celebration buffet and dessert display',
    url: '/images/event-categories/birthday-parties.jpg',
    filename: 'birthday-parties.jpg',
    mimeType: 'image/jpeg',
    size: 124704,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
    displayOrder: 3,
  },
  {
    title: 'Garden Catering Setup',
    alt: 'Outdoor garden catering setup arranged for evening hospitality',
    altText: 'Outdoor garden catering setup arranged for evening hospitality',
    description: 'Outdoor garden catering setup arranged for evening hospitality',
    url: gardenCateringSetup,
    filename: 'garden-catering-setup.webp',
    mimeType: 'image/webp',
    size: 106102,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
    displayOrder: 4,
  },
]

async function ensureGalleryDefaults(placement) {
  const target = placement === 'home-gallery' ? DEFAULT_HOME_GALLERY_MEDIA : DEFAULT_EVENTS_GALLERY_MEDIA
  const endpoint = placement === 'home-gallery'
    ? '/admin/media?placement=home-gallery&limit=100'
    : '/admin/media/events-gallery'
  const existing = getList(await apiRequest(endpoint))
  const existingUrls = new Set(existing.map((item) => item.url))
  let created = 0
  for (const entry of target) {
    if (existingUrls.has(entry.url)) continue
    try {
      await apiRequest('/admin/media', { method: 'POST', body: entry })
      created += 1
    } catch {
      // Ignore individual duplicate/validation error and continue
    }
  }
  return created
}

function getList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results
  return []
}

function getRecordId(record) {
  return record?._id || record?.id || record?.slug || ''
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString()
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'medium' })
}

function formatDuration(value) {
  const seconds = Number(value)
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const wholeSeconds = Math.floor(seconds)
  const minutes = Math.floor(wholeSeconds / 60)
  const remainder = wholeSeconds % 60
  return `${minutes}:${String(remainder).padStart(2, '0')}`
}

function readVideoDuration(file) {
  return new Promise((resolve) => {
    const source = URL.createObjectURL(file)
    const probe = document.createElement('video')
    let finished = false
    const finish = (duration = null) => {
      if (finished) return
      finished = true
      window.clearTimeout(timeout)
      probe.onloadedmetadata = null
      probe.onerror = null
      URL.revokeObjectURL(source)
      probe.removeAttribute('src')
      probe.load()
      resolve(Number.isFinite(duration) && duration >= 0 ? duration : null)
    }
    const timeout = window.setTimeout(() => finish(), 3000)
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => finish(probe.duration)
    probe.onerror = () => finish()
    probe.src = source
  })
}

function pageError(error) {
  return error?.message || 'Something went wrong. Please try again.'
}

function Notice({ error, success }) {
  if (error) return <p className="admin-alert" role="alert">{error}</p>
  if (success) return <p className="admin-success" role="status">{success}</p>
  return null
}

function PageIntro({ eyebrow, title, description, actions }) {
  return (
    <header className="admin-page-intro">
      <div>
        {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="admin-page-description">{description}</p>}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </header>
  )
}

function LoadingLine() {
  return <p className="admin-muted" role="status">Loading records…</p>
}

function AdminModal({ children, labelledBy, onClose, className = '' }) {
  const modalRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    modalRef.current?.querySelector('[data-admin-modal-close]')?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [])

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`admin-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={modalRef}>
        {children}
      </div>
    </div>
  )
}

function EmptyTable({ columns, message }) {
  return (
    <tr>
      <td className="admin-empty-cell" colSpan={columns}>{message}</td>
    </tr>
  )
}

function StatusBadge({ value }) {
  return <span className={`admin-status admin-status--${String(value || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{value || 'Unknown'}</span>
}

export function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      let data = await apiRequest('/admin/dashboard')
      const photoCount = Number(data?.stats?.galleryPhotos ?? data?.statistics?.galleryPhotos ?? 0)
      if (photoCount === 0 && !window.localStorage.getItem('masha_gallery_seeded_v1')) {
        window.localStorage.setItem('masha_gallery_seeded_v1', '1')
        const createdEvents = await ensureGalleryDefaults('events-gallery').catch(() => 0)
        const createdHome = await ensureGalleryDefaults('home-gallery').catch(() => 0)
        if (createdEvents > 0 || createdHome > 0) {
          data = await apiRequest('/admin/dashboard')
        }
      }
      setDashboard(data)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const stats = dashboard?.stats || dashboard?.statistics || {}
  const overviewCards = [
    { label: 'Gallery photos', count: stats.galleryPhotos, href: '/admin/media', action: 'Manage' },
    { label: 'Menu items', count: stats.menuItems, href: '/admin/menu', action: 'Manage' },
    { label: 'Services', count: stats.services, href: '/admin/services', action: 'Manage' },
    { label: 'Pricing packages', count: stats.pricingPackages, href: '/admin/services?tab=pricing', action: 'Manage' },
    { label: 'Enquiries', count: stats.totalEnquiries ?? stats.totalBookings, href: '/admin/enquiries', action: 'View enquiries' },
    { label: 'Customer reviews', count: stats.reviewCount, href: '/admin/reviews', action: 'Manage reviews' },
  ]

  return (
    <>
      <PageIntro
        eyebrow="OVERVIEW"
        title="Dashboard"
        description="Quick counts and direct links to manage your website content."
        actions={<button className="admin-secondary-button" type="button" onClick={load}><RefreshCw size={16} /> Refresh</button>}
      />
      <Notice error={error} />
      {loading ? <LoadingLine /> : (
        <section className="admin-overview-grid" aria-label="Content overview">
          {overviewCards.map(({ label, count, href, action }) => (
            <article className="admin-overview-card" key={label}>
              <p>{label}</p>
              <strong>{Number.isFinite(Number(count)) ? Number(count) : '—'}</strong>
              <Link to={href}>{action} <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </section>
      )}
      {!loading && (
        <section className="admin-quick-actions" aria-label="Quick actions">
          <strong>Quick Actions:</strong>
          <Link to="/admin/media">+ Gallery Photo</Link>
          <Link to="/admin/menu?new=1">+ Menu Dish</Link>
          <Link to="/admin/services?new=1">+ Service</Link>
          <Link to="/admin/services?tab=pricing&new=1">+ Pricing Package</Link>
        </section>
      )}
    </>
  )
}

const enquiryStatuses = ['New', 'Contacted', 'Quoted', 'Confirmed', 'Completed', 'Cancelled']
const displayEnquiryStatus = (status) => {
  const value = String(status || 'new').toLowerCase()
  const match = enquiryStatuses.find((item) => item.toLowerCase() === value)
  return match || enquiryStatuses[0]
}

export function AdminEnquiries({
  sourceFilter = '',
  pageEyebrow = 'BOOKING MANAGEMENT',
  pageTitle = 'Event enquiries',
  pageDescription = 'Review customer requests, update their status and keep private team notes.',
} = {}) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', eventType: '', eventDate: '', submittedDate: '' })
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selected, setSelected] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const query = new URLSearchParams({ page: String(page), limit: '20' })
    if (search.trim()) query.set('search', search.trim())
    if (sourceFilter) query.set('source', sourceFilter)
    Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key, value) })
    try {
      const data = await apiRequest(`/admin/enquiries?${query}`)
      setItems(getList(data))
      setTotalPages(Math.max(1, Number(data?.pages || data?.totalPages) || 1))
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [page, search, filters, sourceFilter])

  useEffect(() => { load() }, [load])

  const openDetails = async (item) => {
    setError('')
    try {
      const record = await apiRequest(`/admin/enquiries/${getRecordId(item)}`)
      setSelected(record)
      setNotes(record.adminNotes || '')
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const updateEnquiry = async (event) => {
    event.preventDefault()
    if (!selected) return
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      status: String(selected.status || 'new').toLowerCase(),
      adminNotes: notes.trim(),
    }
    try {
      const data = await apiRequest(`/admin/enquiries/${getRecordId(selected)}`, { method: 'PATCH', body: payload })
      setSelected(data)
      setNotes(data.adminNotes || '')
      setSuccess('Enquiry details updated.')
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setSaving(false)
    }
  }

  const deleteEnquiry = async (item) => {
    if (!window.confirm(`Delete the enquiry from ${item.name || 'this customer'}? This cannot be undone.`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/enquiries/${getRecordId(item)}`, { method: 'DELETE' })
      if (getRecordId(selected) === getRecordId(item)) setSelected(null)
      setSuccess('Enquiry deleted.')
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const exportCsv = () => {
    const columns = ['name', 'phone', 'email', 'eventType', 'eventDate', 'guestCount', 'status', 'createdAt', 'requirements']
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [columns.join(','), ...items.map((item) => columns.map((key) => quote(item[key])).join(','))].join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'event-enquiries.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageIntro
        eyebrow={selected ? 'CUSTOMER ENQUIRY DETAILS' : pageEyebrow}
        title={selected ? selected.name || 'Customer enquiry' : pageTitle}
        description={selected ? '' : pageDescription}
        actions={selected
          ? <button className="admin-secondary-button" type="button" onClick={() => { setSelected(null); setNotes(''); setSuccess('') }}>Back to enquiries</button>
          : <button className="admin-secondary-button" type="button" onClick={exportCsv} disabled={!items.length}><Download size={16} /> Export CSV</button>}
      />
      <Notice error={error} success={success} />
      {selected ? (
        <div className="admin-enquiry-detail">
          <section className="admin-enquiry-summary" aria-label="Customer and event information">
            <div className="admin-enquiry-detail-field">
              <span>Customer name</span>
              <strong>{selected.name || '—'}</strong>
            </div>
            <div className="admin-enquiry-detail-field">
              <span>Phone number</span>
              <strong>{selected.phone || '—'}</strong>
            </div>
            <div className="admin-enquiry-detail-field">
              <span>Email address</span>
              <strong>{selected.email || '—'}</strong>
            </div>
            <div className="admin-enquiry-detail-field">
              <span>Event details / subject</span>
              <strong>
                {[selected.eventType, selected.eventDate ? `Event Date: ${formatDate(selected.eventDate)}` : '', selected.guestCount ? `Guests: ${selected.guestCount}` : '']
                  .filter(Boolean)
                  .join(' | ') || '—'}
              </strong>
            </div>
            <div className="admin-enquiry-detail-field">
              <span>Submission date</span>
              <strong>{formatDateTime(selected.createdAt)}</strong>
            </div>
            <label className="admin-enquiry-detail-field">
              <span>Management status</span>
              <select
                value={displayEnquiryStatus(selected.status)}
                disabled={saving}
                onChange={(event) => setSelected((current) => ({ ...current, status: event.target.value.toLowerCase() }))}
              >
                {enquiryStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </section>

          <section className="admin-enquiry-message">
            <h3>Original customer message:</h3>
            <p>{selected.requirements || 'No additional message was provided.'}</p>
          </section>

          <form className="admin-enquiry-notes" onSubmit={updateEnquiry}>
            <label htmlFor="enquiry-private-notes">
              <strong>Notes &amp; Follow-up</strong>
              <span>Private notes for event coordinators. These notes are strictly separate and never shown publicly to customers.</span>
            </label>
            <textarea
              id="enquiry-private-notes"
              maxLength={5000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Record call logs, client budget, special dish preferences, venue inspection notes, or coordinator assignments..."
            />
            <div className="admin-enquiry-notes-actions">
              <button className="admin-primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save Notes & Status'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <section className="admin-panel">
          <form className="admin-filter-bar" onSubmit={(event) => { event.preventDefault(); setPage(1); load() }}>
            <label className="admin-field admin-filter-search"><span>Search enquiries</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, phone, email…" /></label>
            <label className="admin-field"><span>Status</span><select value={filters.status} onChange={(event) => { setFilters({ ...filters, status: event.target.value }); setPage(1) }}><option value="">All statuses</option>{enquiryStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="admin-field"><span>Event type</span><input value={filters.eventType} onChange={(event) => { setFilters({ ...filters, eventType: event.target.value }); setPage(1) }} placeholder="Any event" /></label>
            <label className="admin-field"><span>Event date</span><input type="date" value={filters.eventDate} onChange={(event) => { setFilters({ ...filters, eventDate: event.target.value }); setPage(1) }} /></label>
            <label className="admin-field"><span>Submitted</span><input type="date" value={filters.submittedDate} onChange={(event) => { setFilters({ ...filters, submittedDate: event.target.value }); setPage(1) }} /></label>
          </form>
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Customer</th><th>Phone number</th><th>Email</th><th>Event type</th><th>Event date</th><th>Guests</th><th>Submitted</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {loading ? <EmptyTable columns={10} message="Loading enquiries…" /> : items.length ? items.map((item) => {
                  const status = displayEnquiryStatus(item.status)
                  const hasNotes = Boolean(String(item.adminNotes || item.privateNote || '').trim())
                  return (
                    <tr key={getRecordId(item)}>
                      <td>{item.name || item.customerName || '—'}</td>
                      <td>{item.phone || '—'}</td>
                      <td>{item.email || '—'}</td>
                      <td>{item.eventType || '—'}</td>
                      <td>{formatDate(item.eventDate)}</td><td>{item.guestCount ?? '—'}</td>
                      <td>{formatDate(item.createdAt)}</td>
                      <td>{hasNotes ? <span className="admin-enquiry-notes-badge">Notes Added</span> : <span className="admin-muted">—</span>}</td>
                      <td><span className={`admin-status admin-enquiry-status--${status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{status}</span></td>
                      <td className="admin-row-actions">
                        <button className="admin-view-notes-button" type="button" onClick={() => openDetails(item)}>View &amp; Notes</button>
                        <button className="admin-delete-enquiry-button" type="button" aria-label={`Delete enquiry from ${item.name || 'customer'}`} onClick={() => deleteEnquiry(item)}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  )
                }) : <EmptyTable columns={10} message="No enquiries match these filters." />}
              </tbody>
            </table>
          </div>
          <div className="admin-pagination"><span>Page {page} of {totalPages}</span><div><button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div></div>
        </section>
      )}
    </>
  )
}

export function AdminReviews() {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState('text')
  const [videoItems, setVideoItems] = useState([])
  const [videoLoading, setVideoLoading] = useState(false)
  const [videoPage, setVideoPage] = useState(1)
  const [videoPages, setVideoPages] = useState(1)
  const [videoError, setVideoError] = useState('')
  const [videoSuccess, setVideoSuccess] = useState('')
  const [videoFormOpen, setVideoFormOpen] = useState(false)
  const [videoName, setVideoName] = useState('')
  const [videoEventType, setVideoEventType] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [videoDuration, setVideoDuration] = useState(null)
  const [videoUploading, setVideoUploading] = useState(false)
  const [previewVideoId, setPreviewVideoId] = useState('')
  const [videoPlaybackError, setVideoPlaybackError] = useState('')
  const videoFileInput = useRef(null)
  const videoSelection = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest(`/admin/reviews?status=${encodeURIComponent(status)}`)
      setItems(getList(data))
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => { load() }, [load])

  const moderate = async (item, nextStatus) => {
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/reviews/${getRecordId(item)}`, { method: 'PATCH', body: { status: nextStatus } })
      setSuccess(`Review ${nextStatus}.`)
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const remove = async (item) => {
    if (!window.confirm('Delete this customer review permanently?')) return
    try {
      await apiRequest(`/admin/reviews/${getRecordId(item)}`, { method: 'DELETE' })
      setSuccess('Review deleted.')
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const loadVideoReviews = useCallback(async (page = videoPage) => {
    setVideoLoading(true)
    setVideoError('')
    try {
      const data = await apiRequest(`/admin/video-reviews?page=${page}&limit=12`)
      setVideoItems(getList(data))
      setVideoPages(Math.max(1, Number(data?.pages) || 1))
    } catch (requestError) {
      setVideoError(pageError(requestError))
    } finally {
      setVideoLoading(false)
    }
  }, [videoPage])

  useEffect(() => {
    if (activeTab === 'videos') loadVideoReviews(videoPage)
  }, [activeTab, loadVideoReviews, videoPage])

  const resetVideoForm = () => {
    videoSelection.current += 1
    setVideoName('')
    setVideoEventType('')
    setVideoFile(null)
    setVideoDuration(null)
    setVideoFormOpen(false)
    if (videoFileInput.current) videoFileInput.current.value = ''
  }

  const chooseVideo = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const extension = String(file.name || '').toLowerCase().split('.').pop()
    if (!['mp4', 'webm'].includes(extension)) {
      videoSelection.current += 1
      setVideoFile(null)
      setVideoDuration(null)
      setVideoError('Choose an MP4 or WebM video.')
      return
    }
    if (file.size > 100 * 1024 * 1024) {
      videoSelection.current += 1
      setVideoFile(null)
      setVideoDuration(null)
      setVideoError('Video exceeds the 100 MB upload limit.')
      return
    }
    const selection = ++videoSelection.current
    setVideoError('')
    setVideoFile(file)
    setVideoDuration(null)
    const duration = await readVideoDuration(file)
    if (selection === videoSelection.current) setVideoDuration(duration)
  }

  const uploadVideoReview = async (event) => {
    event.preventDefault()
    if (!videoFile) {
      setVideoError('Choose an MP4 or WebM video to upload.')
      return
    }
    setVideoUploading(true)
    setVideoError('')
    setVideoSuccess('')
    try {
      const measuredDuration = Number.isFinite(videoDuration)
        ? videoDuration
        : await readVideoDuration(videoFile)
      const formData = new FormData()
      formData.append('file', videoFile)
      formData.append('customerName', videoName.trim())
      formData.append('eventType', videoEventType)
      if (Number.isFinite(measuredDuration)) formData.append('duration', String(measuredDuration))
      await apiRequest('/admin/video-reviews', { method: 'POST', body: formData })
      setVideoSuccess('Video review uploaded and published.')
      resetVideoForm()
      setVideoPage(1)
      await loadVideoReviews(1)
    } catch (requestError) {
      setVideoError(pageError(requestError))
    } finally {
      setVideoUploading(false)
    }
  }

  const removeVideoReview = async (item) => {
    const identity = item.customerName || 'anonymous customer'
    const event = item.eventType ? ` (${item.eventType})` : ''
    if (!window.confirm(`Delete the video review from ${identity}${event}? This cannot be undone.`)) return
    setVideoError('')
    setVideoSuccess('')
    try {
      await apiRequest(`/admin/video-reviews/${getRecordId(item)}`, { method: 'DELETE' })
      if (previewVideoId === getRecordId(item)) setPreviewVideoId('')
      setVideoSuccess('Video review deleted.')
      setVideoPage(1)
      await loadVideoReviews(1)
    } catch (requestError) {
      setVideoError(pageError(requestError))
    }
  }

  return (
    <>
      <PageIntro eyebrow="CUSTOMER FEEDBACK" title="Customer reviews" description="New reviews appear on the homepage as soon as they are submitted. Use Hide to remove a review from public view." />
      <div className="admin-tabs" role="tablist" aria-label="Customer review type">
        <button type="button" role="tab" aria-selected={activeTab === 'text'} onClick={() => setActiveTab('text')}>Text Reviews</button>
        <button type="button" role="tab" aria-selected={activeTab === 'videos'} onClick={() => setActiveTab('videos')}>Video Reviews</button>
      </div>
      {activeTab === 'text' ? (
        <>
          <Notice error={error} success={success} />
          <section className="admin-panel">
            <label className="admin-field admin-status-filter"><span>Review status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="approved">Published</option><option value="rejected">Hidden</option><option value="pending">Pending</option><option value="">All reviews</option></select></label>
            <div className="admin-review-list">
              {loading ? <LoadingLine /> : items.length ? items.map((item) => (
                <article className="admin-review-item" key={getRecordId(item)}>
                  <div className="admin-review-item-header"><div><h3>{item.name}</h3><p>{item.eventType || 'Event not specified'} · {formatDate(item.createdAt)}</p></div><StatusBadge value={item.status} /></div>
                  <p className="admin-review-rating" aria-label={`${item.rating} out of 5 stars`}>{'★'.repeat(Math.max(0, Math.min(5, Number(item.rating) || 0)))}<span>{'★'.repeat(Math.max(0, 5 - Math.min(5, Number(item.rating) || 0)))}</span></p>
                  <blockquote>{item.review || item.message}</blockquote>
                  <div className="admin-row-actions">
                    {item.status !== 'approved' && <button type="button" onClick={() => moderate(item, 'approved')}>Publish / Restore</button>}
                    {item.status !== 'rejected' && <button type="button" onClick={() => moderate(item, 'rejected')}>Hide</button>}
                    <button type="button" className="admin-danger-link" onClick={() => remove(item)}><Trash2 size={15} /> Delete</button>
                  </div>
                </article>
              )) : <p className="admin-empty-state">No reviews found for this status.</p>}
            </div>
          </section>
        </>
      ) : (
        <>
          <Notice error={videoError} success={videoSuccess} />
          <section className="admin-panel admin-video-reviews">
            <div className="admin-panel-heading">
              <div><p className="admin-eyebrow">VIDEO TESTIMONIALS</p><h3>Customer Video Reviews</h3></div>
              <button type="button" className="admin-primary-button" onClick={() => {
                setVideoError('')
                setVideoSuccess('')
                setVideoFormOpen(true)
              }}><Plus size={16} /> Add Video Review</button>
            </div>
            {videoFormOpen && (
              <form className="admin-form admin-video-review-form" onSubmit={uploadVideoReview}>
                <label className="admin-field">
                  <span>Customer name <small>(optional)</small></span>
                  <input value={videoName} maxLength={120} disabled={videoUploading} onChange={(event) => setVideoName(event.target.value)} placeholder="Leave blank to keep anonymous" />
                </label>
                <label className="admin-field">
                  <span>Event type <small>(optional)</small></span>
                  <select value={videoEventType} disabled={videoUploading} onChange={(event) => setVideoEventType(event.target.value)}>
                    <option value="">Select event type</option>
                    <option>Wedding Events</option>
                    <option>Corporate Events</option>
                    <option>Engagement</option>
                    <option>Birthday Party</option>
                    <option>Baby Shower</option>
                    <option>Housewarming</option>
                  </select>
                </label>
                <div className="admin-field admin-field--wide">
                  <span>Video file <strong aria-hidden="true">*</strong></span>
                  <input ref={videoFileInput} className="admin-service-file-input" type="file" accept=".mp4,.webm,video/mp4,video/webm" disabled={videoUploading} onChange={chooseVideo} />
                  <button type="button" className="admin-secondary-button" disabled={videoUploading} onClick={() => videoFileInput.current?.click()}><Upload size={16} /> Upload Video from Device</button>
                  {videoFile && (
                    <p className="admin-video-selected-file" aria-live="polite">
                      {videoFile.name}{videoDuration !== null ? ` · ${formatDuration(videoDuration)}` : ''}
                    </p>
                  )}
                  <small>
                    MP4 or WebM · Maximum 100 MB
                    <br />
                    Note: Prefer 2:1 ratio for better video quality.
                  </small>
                </div>
                <div className="admin-form-actions admin-field--wide">
                  <button className="admin-primary-button" type="submit" disabled={videoUploading || !videoFile}>
                    {videoUploading ? <><LoaderCircle className="admin-upload-spinner" size={16} /> Uploading…</> : 'Upload Video'}
                  </button>
                  <button className="admin-secondary-button" type="button" disabled={videoUploading} onClick={resetVideoForm}>Cancel</button>
                </div>
              </form>
            )}
            {videoLoading ? <LoadingLine /> : videoItems.length ? (
              <div className="admin-video-review-grid">
                {videoItems.map((item) => {
                  const id = getRecordId(item)
                  const previewing = previewVideoId === id
                  return (
                    <article className="admin-video-review-card" key={id}>
                      {previewing ? (
                        <video
                          className="admin-video-review-preview"
                          src={resolveMediaUrl(item.videoUrl)}
                          poster={item.posterUrl ? resolveMediaUrl(item.posterUrl) : undefined}
                          autoPlay
                          controls
                          preload="metadata"
                          playsInline
                          aria-label={`Preview video review${item.customerName ? ` from ${item.customerName}` : ''}`}
                          onError={() => setVideoPlaybackError('This video could not be played. Check that the upload is a supported MP4 or WebM file and try again.')}
                        />
                      ) : (
                        <button
                          type="button"
                          className="admin-video-review-poster"
                          onClick={() => {
                            setVideoPlaybackError('')
                            setPreviewVideoId(id)
                          }}
                          aria-label={`Preview video review${item.customerName ? ` from ${item.customerName}` : ''}`}
                        >
                          {item.posterUrl ? <img src={resolveMediaUrl(item.posterUrl)} alt="" loading="lazy" /> : <Video size={30} aria-hidden="true" />}
                          <span><Play size={18} fill="currentColor" aria-hidden="true" /></span>
                        </button>
                      )}
                      {previewing && videoPlaybackError && (
                        <p className="admin-alert" role="alert">{videoPlaybackError}</p>
                      )}
                      <div className="admin-video-review-details">
                        <div>
                          {item.customerName && <h4>{item.customerName}</h4>}
                          {!item.customerName && <h4>Anonymous customer</h4>}
                          <p>{[item.eventType, formatDuration(item.duration)].filter(Boolean).join(' · ') || 'Event not specified'}</p>
                        </div>
                        <div className="admin-row-actions">
                          {previewing && <button type="button" onClick={() => setPreviewVideoId('')}>Close preview</button>}
                          <button type="button" className="admin-danger-link" onClick={() => removeVideoReview(item)}><Trash2 size={15} /> Delete</button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : <p className="admin-empty-state">No customer video reviews yet. Add a video review to publish it on the homepage.</p>}
            {!videoLoading && videoPages > 1 && (
              <div className="admin-pagination">
                <span>Page {videoPage} of {videoPages}</span>
                <div>
                  <button type="button" disabled={videoPage <= 1} onClick={() => setVideoPage((page) => page - 1)}>Previous</button>
                  <button type="button" disabled={videoPage >= videoPages} onClick={() => setVideoPage((page) => page + 1)}>Next</button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}

const field = (name, label, type = 'text', options = {}) => ({ name, label, type, ...options })

function makeEventSlug(value) {
  return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function makeUniqueSlug(value, records) {
  const base = makeEventSlug(value) || `item-${Date.now()}`
  const existingSlugs = new Set(records.map((record) => record.slug).filter(Boolean))
  let slug = base
  let suffix = 2
  while (existingSlugs.has(slug)) {
    slug = `${base}-${suffix}`
    suffix += 1
  }
  return slug
}

function AdminCrud({
  title,
  description,
  endpoint,
  listEndpoint,
  fixedPayload,
  fields,
  singular = 'item',
  plural,
  addLabel,
  startWithNew = false,
  modalForNew = false,
  recordActions,
  extraActions,
  cardImageField,
  cardFallbackImages,
  cardLegacyImages,
  cardSecondary,
  cardStatus,
  cardOnlyWithImage = false,
}) {
  const fetchEndpoint = listEndpoint || endpoint
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const imageReconciliationRequests = useRef(new Map())

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const records = getList(await apiRequest(fetchEndpoint))
      setItems(records)
      if (cardImageField && cardFallbackImages) {
        for (const item of records) {
          const fallbackImage = cardFallbackImages[item.slug]
          const savedImage = item[cardImageField] || (cardImageField === 'coverImage' ? item.image : '')
          const legacyImage = cardLegacyImages?.[item.slug]
          const id = getRecordId(item)
          if (!fallbackImage || (savedImage && savedImage !== legacyImage) || !id) continue

          let request = imageReconciliationRequests.current.get(id)
          if (!request) {
            const body = cardImageField === 'coverImage'
              ? { coverImage: fallbackImage, image: fallbackImage }
              : { [cardImageField]: fallbackImage }
            request = apiRequest(`${endpoint}/${id}`, { method: 'PATCH', body })
              .finally(() => imageReconciliationRequests.current.delete(id))
            imageReconciliationRequests.current.set(id, request)
          }
          const updated = await request
          setItems((current) => current.map((record) => (
            getRecordId(record) === id ? { ...record, ...updated } : record
          )))
        }
      }
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [cardFallbackImages, cardImageField, cardLegacyImages, endpoint, fetchEndpoint])

  useEffect(() => { load() }, [load])

  const startNew = useCallback(() => {
    setEditing(null)
    setForm(Object.fromEntries(fields.map((entry) => [
      entry.name,
      entry.type === 'checkbox'
        ? Boolean(entry.defaultValue)
        : entry.defaultValue ?? '',
    ])))
    setError('')
    setSuccess('')
  }, [fields])

  useEffect(() => {
    if (startWithNew) startNew()
  }, [startNew, startWithNew])

  const startEdit = (item) => {
    setEditing(item)
    setForm(Object.fromEntries(fields.map((entry) => {
      let value = item[entry.name]
      if (entry.name === 'coverImage' && !value) value = item.image || item.imageUrl || item.url || ''
      if (entry.name === 'image' && !value) value = item.coverImage || item.imageUrl || item.url || ''
      if (entry.type === 'checkbox') return [entry.name, Boolean(value)]
      if (entry.type === 'number') return [entry.name, value ?? '']
      if (entry.type === 'list' || entry.type === 'media-list') return [entry.name, Array.isArray(value) ? value.join(', ') : value || '']
      if (entry.type === 'select') {
        const option = entry.options?.find((choice) => choice.value === value || choice.label === value)
        return [entry.name, option?.value ?? value ?? '']
      }
      return [entry.name, value ?? '']
    })))
    setError('')
    setSuccess('')
  }

  const handleFieldChange = (fieldName, value) => {
    setForm((current) => ({ ...current, [fieldName]: value }))
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      ...(fixedPayload || {}),
      ...Object.fromEntries(fields.map((entry) => {
        let value = form[entry.name]
        if (entry.type === 'number') value = value === '' ? undefined : Number(value)
        if (entry.type === 'checkbox') value = Boolean(value)
        if (entry.type === 'list' || entry.type === 'media-list') value = String(value || '').split(',').map((part) => part.trim()).filter(Boolean)
        return [entry.name, value]
      }).filter(([, value]) => value !== undefined)),
    }
    if (!editing && (payload.name || payload.title)) {
      payload.slug = makeUniqueSlug(payload.name || payload.title, items)
    }
    const hasCoverImageField = fields.some((f) => f.name === 'coverImage')
    const hasImageField = fields.some((f) => f.name === 'image')
    if (hasCoverImageField && hasImageField) {
      if (payload.coverImage && !payload.image) payload.image = payload.coverImage
      if (payload.image && !payload.coverImage) payload.coverImage = payload.image
    }
    try {
      if (editing) await apiRequest(`${endpoint}/${getRecordId(editing)}`, { method: 'PATCH', body: payload })
      else await apiRequest(endpoint, { method: 'POST', body: payload })
      setSuccess(`${singular} ${editing ? 'updated' : 'created'}.`)
      setEditing(null)
      setForm({})
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Delete this ${singular}? This cannot be undone.`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`${endpoint}/${getRecordId(item)}`, { method: 'DELETE' })
      setSuccess(`${singular} deleted.`)
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const togglePublish = async (item) => {
    setError('')
    setSuccess('')
    const nextPublished = !item.isPublished
    try {
      await apiRequest(`${endpoint}/${getRecordId(item)}`, {
        method: 'PATCH',
        body: { isPublished: nextPublished },
      })
      setSuccess(`${displayName(item)} ${nextPublished ? 'published' : 'unpublished'}.`)
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const displayName = (item) => item.name || item.title || item.label || item.key || item.slug || getRecordId(item)
  const secondary = (item) => item.description || item.eventType || item.category || item.status || ''
  const imageRecords = cardOnlyWithImage
    ? items.filter((item) => item[cardImageField])
    : items
  const textRecords = cardOnlyWithImage
    ? items.filter((item) => !item[cardImageField])
    : []

  const renderTextRecords = (records) => records.length ? (
    <ul className="admin-record-list">
      {records.map((item) => (
        <li key={getRecordId(item)}>
          <div><strong>{displayName(item)}</strong><span>{secondary(item)}</span></div>
          <div className="admin-record-actions">
            {recordActions?.(item)}
            {fields.some((f) => f.name === 'isPublished') && (
              <button
                type="button"
                aria-label={`${item.isPublished ? 'Unpublish' : 'Publish'} ${displayName(item)}`}
                onClick={() => togglePublish(item)}
              >
                {item.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                <span>{item.isPublished ? 'Unpublish' : 'Publish'}</span>
              </button>
            )}
            <button type="button" aria-label={`Edit ${displayName(item)}`} onClick={() => startEdit(item)}><Pencil size={15} /></button>
            <button type="button" aria-label={`Delete ${displayName(item)}`} onClick={() => remove(item)}><Trash2 size={15} /></button>
          </div>
        </li>
      ))}
    </ul>
  ) : null

  const closeEditor = () => {
    setEditing(null)
    setForm({})
    setError('')
  }

  const editorIsModal = Boolean(editing || modalForNew)
  const editorPanel = (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">{editing ? 'EDIT RECORD' : 'NEW RECORD'}</p><h3 id="admin-crud-editor-heading">{editing ? `Edit ${singular}` : `Add ${singular}`}</h3></div><button className="admin-text-button" data-admin-modal-close={editorIsModal ? 'true' : undefined} type="button" onClick={closeEditor}>{editorIsModal ? 'Close' : 'Cancel'}</button></div>
      <Notice error={error} />
      <form className="admin-form" onSubmit={save}>
        {fields.map((entry) => (
          entry.type === 'checkbox' ? (
            <label className="admin-check-field" key={entry.name}><input type="checkbox" checked={Boolean(form[entry.name])} onChange={(event) => handleFieldChange(entry.name, event.target.checked)} /><span>{entry.label}</span></label>
          ) : entry.type === 'media' ? (
            <div className={`admin-field${entry.wide ? ' admin-field--wide' : ''}`} key={entry.name}>
              <AdminMediaPicker
                label={entry.label || 'Select Image'}
                value={form[entry.name] ?? ''}
                onChange={(value) => handleFieldChange(entry.name, value)}
                required={entry.required}
                onError={(message) => {
                  setError(message)
                  setSuccess('')
                }}
              />
            </div>
          ) : entry.type === 'media-list' ? (
            <div className={`admin-field${entry.wide ? ' admin-field--wide' : ''}`} key={entry.name}>
              <AdminMediaMultiPicker
                label={entry.label || 'Select Images'}
                value={form[entry.name] ?? ''}
                onChange={(value) => handleFieldChange(entry.name, value)}
                onError={(message) => {
                  setError(message)
                  setSuccess('')
                }}
              />
            </div>
          ) : (
            <label className={`admin-field${entry.wide ? ' admin-field--wide' : ''}`} key={entry.name}>
              <span>{entry.label}</span>
              {entry.type === 'textarea' || entry.type === 'list' ? (
                <textarea rows={entry.rows || 3} maxLength={entry.maxLength} required={entry.required} placeholder={entry.placeholder || (entry.type === 'list' ? 'Separate values with commas' : '')} value={form[entry.name] ?? ''} onChange={(event) => handleFieldChange(entry.name, event.target.value)} />
              ) : entry.type === 'select' ? (
                <select value={form[entry.name] ?? ''} required={entry.required} onChange={(event) => handleFieldChange(entry.name, event.target.value)}><option value="">Select…</option>{entry.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
              ) : (
                <input type={entry.type === 'number' ? 'number' : 'text'} min={entry.min} max={entry.max} maxLength={entry.maxLength} required={entry.required} placeholder={entry.placeholder || ''} value={form[entry.name] ?? ''} onChange={(event) => handleFieldChange(entry.name, event.target.value)} />
              )}
            </label>
          )
        ))}
        <div className="admin-form-actions admin-field--wide"><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </section>
  )

  return (
    <section className="admin-crud">
      <PageIntro
        eyebrow="CONTENT MANAGEMENT"
        title={title}
        description={description}
        actions={
          <>
            {extraActions?.({ items, reload: load, setError, setSuccess })}
            <button className="admin-primary-button" type="button" onClick={startNew}>
              <Plus size={17} /> {addLabel || `Add ${singular}`}
            </button>
          </>
        }
      />
      <Notice error={Object.keys(form).length ? '' : error} success={success} />
      <div className={`admin-crud-layout${cardImageField ? ' admin-crud-layout--image-cards' : ''}`}>
        <section className="admin-panel">
          <div className="admin-panel-heading"><div><p className="admin-eyebrow">SAVED RECORDS</p><h3>{items.length} {items.length === 1 ? singular : plural || `${singular}s`}</h3></div><button className="admin-icon-button" type="button" aria-label="Refresh records" onClick={load}><RefreshCw size={17} /></button></div>
          {loading ? <LoadingLine /> : items.length ? (
            <>
              {cardImageField && imageRecords.length > 0 && (
                <ul className="admin-content-card-grid">
                  {imageRecords.map((item) => (
                    <AdminContentCard
                      key={getRecordId(item)}
                      image={item[cardImageField] || item.coverImage || item.image || item.imageUrl || item.url || (Array.isArray(item.galleryImages) && item.galleryImages[0])}
                      fallbackImage={cardFallbackImages?.[item.slug] || cardFallbackImages?.weddings || eventCategoryImages?.weddings}
                      title={displayName(item)}
                      secondary={cardSecondary?.(item)}
                      status={cardStatus?.(item)}
                    >
                      {recordActions?.(item)}
                      {fields.some((f) => f.name === 'isPublished') && (
                        <button
                          type="button"
                          aria-label={`${item.isPublished ? 'Unpublish' : 'Publish'} ${displayName(item)}`}
                          onClick={() => togglePublish(item)}
                        >
                          {item.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                          <span>{item.isPublished ? 'Unpublish' : 'Publish'}</span>
                        </button>
                      )}
                      <button type="button" aria-label={`Edit ${displayName(item)}`} onClick={() => startEdit(item)}><Pencil size={15} /><span>Edit</span></button>
                      <button type="button" aria-label={`Delete ${displayName(item)}`} onClick={() => remove(item)}><Trash2 size={15} /><span>Delete</span></button>
                    </AdminContentCard>
                  ))}
                </ul>
              )}
              {renderTextRecords(cardImageField ? textRecords : items)}
            </>
          ) : <p className="admin-empty-state">No records yet. Existing website content is preserved on the public pages.</p>}
        </section>
        {(editing || Object.keys(form).length > 0) && (
          editorIsModal
            ? <AdminModal labelledBy="admin-crud-editor-heading" onClose={closeEditor}>{editorPanel}</AdminModal>
            : editorPanel
        )}
      </div>
    </section>
  )
}

const menuItemFields = [
  field('name', 'Item name', 'text', { required: true }),
  field('categoryId', 'Category', 'select', { required: true, options: [] }),
  field('foodType', 'Food type', 'select', { required: true, defaultValue: 'other', options: [
    { value: 'veg', label: 'Veg' },
    { value: 'non-veg', label: 'Non-Veg' },
    { value: 'vegan', label: 'Vegan' },
    { value: 'other', label: 'Other' },
  ] }),
  field('price', 'Price (INR)', 'number', { min: 0 }),
  field('unit', 'Price unit (e.g. plate, guest)', 'text'),
  field('priceLabel', 'Custom price label (optional)', 'text'),
  field('image', 'Image', 'media', { required: true, wide: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const categoryFields = [
  field('name', 'Category name', 'text', { required: true }),
]

export function AdminMenu() {
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get('tab') || 'items')
  const startWithNew = new URLSearchParams(window.location.search).get('new') === '1'
  const [categories, setCategories] = useState([])
  const [categoryError, setCategoryError] = useState('')

  useEffect(() => {
    apiRequest('/admin/categories')
      .then((data) => setCategories(getList(data)))
      .catch((requestError) => setCategoryError(pageError(requestError)))
  }, [])

  const itemFields = menuItemFields.map((entry) => (
    entry.name === 'categoryId'
      ? {
        ...entry,
        options: categories.map((category) => ({
          value: category._id || category.id || category.slug,
          label: category.name,
        })),
      }
      : entry
  ))

  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Menu management">
        <button type="button" role="tab" aria-selected={tab === 'items'} onClick={() => setTab('items')}>Menu items</button>
        <button type="button" role="tab" aria-selected={tab === 'categories'} onClick={() => setTab('categories')}>Categories</button>
      </div>
      {tab === 'items' && <Notice error={categoryError} />}
      {tab === 'categories' ? (
        <AdminCrud title="Menu categories" description="Maintain the existing menu category structure." endpoint="/admin/categories" fields={categoryFields} singular="category" />
      ) : (
        <AdminCrud
          title="Menu items"
          description="Manage published dishes and select existing or uploaded photographs."
          endpoint="/admin/menu"
          fields={itemFields}
          singular="menu item"
          startWithNew={startWithNew}
          modalForNew
          cardImageField="image"
          cardSecondary={(item) => {
            const category = categories.find((entry) => getRecordId(entry) === String(item.categoryId))
            const priceText = item.priceLabel
              || (item.price !== undefined && item.price !== null && item.price !== ''
                ? `₹${Number(item.price).toLocaleString('en-IN')}${item.unit ? ` / ${item.unit}` : ''}`
                : '')
            return [category?.name || item.categoryName, item.foodType, priceText].filter(Boolean).join(' · ')
          }}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
        />
      )}
    </div>
  )
}

const serviceFields = [
  field('name', 'Service name', 'text', { required: true }),
  field('description', 'Description', 'textarea', { wide: true, maxLength: 1500 }),
  field('details', 'Service details (comma-separated)', 'list', { wide: true }),
  field('image', 'Service Image', 'media', { wide: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const pricingFields = [
  field('name', 'Package name', 'text', { required: true }),
  field('price', 'Price (INR)', 'number', { min: 0, required: true }),
  field('currency', 'Currency code', 'text', { required: true }),
  field('unit', 'Pricing unit', 'text'),
  field('description', 'Description', 'textarea', { wide: true, maxLength: 1000 }),
  field('inclusions', 'Included services (comma-separated)', 'list', { wide: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

export function AdminServices() {
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState(query.get('tab') || 'services')
  const startWithNew = query.get('new') === '1'
  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Services and pricing">
        <button type="button" role="tab" aria-selected={tab === 'services'} onClick={() => setTab('services')}>Services</button>
        <button type="button" role="tab" aria-selected={tab === 'pricing'} onClick={() => setTab('pricing')}>Pricing</button>
      </div>
      {tab === 'pricing' ? (
        <AdminCrud title="Services & pricing" description="Update pricing packages and their published status." endpoint="/admin/pricing" fields={pricingFields} singular="pricing package" startWithNew={startWithNew} />
      ) : (
        <AdminCrud
          title="Services"
          description="Manage service descriptions and existing visual assets."
          endpoint="/admin/services"
          fields={serviceFields}
          singular="service"
          startWithNew={startWithNew}
          modalForNew
          cardImageField="image"
          cardFallbackImages={serviceImages}
          cardLegacyImages={legacyServiceImages}
          cardSecondary={(item) => item.description}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
        />
      )}
    </div>
  )
}

const eventFields = [
  field('title', 'Category title', 'text', { required: true, placeholder: 'e.g. Weddings, Corporate Events' }),
  field('shortDescription', 'Short description', 'textarea', { wide: true, maxLength: 500, placeholder: 'Brief summary of this category' }),
  field('coverImage', 'Category cover image', 'media', { required: true, wide: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

function EventItemsManager({ categories, initialCategoryId = '' }) {
  const [items, setItems] = useState([])
  const [categoryId, setCategoryId] = useState(initialCategoryId)
  const [publishedFilter, setPublishedFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({})
  const [editingId, setEditingId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const query = new URLSearchParams({ page: '1', limit: '100' })
    if (categoryId) query.set('categoryId', categoryId)
    if (publishedFilter) query.set('isPublished', publishedFilter)
    if (search.trim()) query.set('search', search.trim())
    try {
      setItems(getList(await apiRequest(`/admin/event-items?${query}`)))
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [categoryId, publishedFilter, search])

  useEffect(() => { load() }, [load])
  useEffect(() => { setCategoryId(initialCategoryId) }, [initialCategoryId])

  const startNew = () => {
    setForm({
      title: '',
      categoryId: categoryId || '',
      shortDescription: '',
      description: '',
      coverImage: '',
      isPublished: true,
    })
    setEditingId('')
    setError('')
    setSuccess('')
  }

  const edit = async (item) => {
    setError('')
    setSuccess('')
    try {
      const record = await apiRequest(`/admin/event-items/${getRecordId(item)}`)
      setForm({
        title: record.title || '',
        categoryId: record.categoryId || '',
        shortDescription: record.shortDescription || '',
        description: record.description || '',
        coverImage: record.coverImage || '',
        isPublished: Boolean(record.isPublished),
      })
      setEditingId(getRecordId(item))
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const save = async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      ...form,
      title: String(form.title || '').trim(),
      shortDescription: String(form.shortDescription || '').trim(),
      description: String(form.description || '').trim(),
    }
    if (!editingId) {
      payload.slug = makeUniqueSlug(form.title, items.filter((item) => String(item.categoryId) === String(form.categoryId)))
    }
    try {
      if (editingId) {
        await apiRequest(`/admin/event-items/${editingId}`, { method: 'PATCH', body: payload })
        setSuccess('Event updated.')
      } else {
        await apiRequest('/admin/event-items', { method: 'POST', body: payload })
        setSuccess('Event created.')
      }
      setForm({})
      setEditingId('')
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/event-items/${getRecordId(item)}`, { method: 'DELETE' })
      setSuccess('Event deleted.')
      if (editingId === getRecordId(item)) {
        setForm({})
        setEditingId('')
      }
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const togglePublish = async (item) => {
    setError('')
    setSuccess('')
    const nextPublished = !item.isPublished
    try {
      await apiRequest(`/admin/event-items/${getRecordId(item)}`, {
        method: 'PATCH',
        body: { isPublished: nextPublished },
      })
      setSuccess(`“${item.title}” ${nextPublished ? 'published' : 'unpublished'}.`)
      await load()
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const selectedCategory = categories.find((category) => getRecordId(category) === categoryId)
  const categoryName = (id) => categories.find((category) => getRecordId(category) === String(id))?.name ||
    categories.find((category) => getRecordId(category) === String(id))?.title || '—'
  const closeEditor = () => {
    setForm({})
    setEditingId('')
    setError('')
  }

  const eventEditorPanel = (
    <section className="admin-panel admin-event-form-panel">
      <div className="admin-panel-heading">
        <div><p className="admin-eyebrow">{editingId ? 'EDIT EVENT' : 'NEW EVENT'}</p><h3 id="admin-event-editor-heading">{editingId ? 'Edit Event' : 'Add New Event'}</h3></div>
          <button type="button" className="admin-text-button" data-admin-modal-close="true" onClick={closeEditor}>Close</button>
      </div>
      <Notice error={error} />
      <form className="admin-form admin-form-grid" onSubmit={save}>
        <label className="admin-field"><span>Event Title *</span><input required maxLength={180} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label>
        <label className="admin-field"><span>Event Category *</span><select required value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}><option value="">Select a category…</option>{categories.map((category) => <option key={getRecordId(category)} value={getRecordId(category)}>{category.name || category.title}</option>)}</select></label>
        <label className="admin-field admin-field--wide"><span>Short Description</span><textarea rows={2} maxLength={500} value={form.shortDescription} onChange={(event) => setForm((current) => ({ ...current, shortDescription: event.target.value }))} /></label>
        <label className="admin-field admin-field--wide"><span>Full Description</span><textarea rows={5} maxLength={6000} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></label>
        <div className="admin-field admin-field--wide">
          <AdminMediaPicker label="Event Image" value={form.coverImage || form.image} onChange={(value) => setForm((current) => ({ ...current, coverImage: value, image: value }))} required onError={setError} />
        </div>
        <label className="admin-check-field"><input type="checkbox" checked={Boolean(form.isPublished)} onChange={(event) => setForm((current) => ({ ...current, isPublished: event.target.checked }))} /><span>Published</span></label>
        <div className="admin-form-actions admin-field--wide">
          <button className="admin-secondary-button" type="button" onClick={closeEditor}>Cancel</button>
          <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Event'}</button>
        </div>
      </form>
    </section>
  )

  return (
    <section className="admin-crud">
      <PageIntro
        eyebrow="CONTENT MANAGEMENT"
        title={selectedCategory ? `Events in ${selectedCategory.name || selectedCategory.title}` : 'Individual Events'}
        description="Add and manage event experiences under the existing event categories."
        actions={<button className="admin-primary-button" type="button" onClick={startNew}><Plus size={17} /> Add New Event</button>}
      />
      <Notice error={Object.keys(form).length ? '' : error} success={success} />
      <section className="admin-panel">
        <form className="admin-filter-bar event-item-filters" onSubmit={(event) => event.preventDefault()}>
          <label className="admin-field admin-filter-search">
            <span>Search events</span>
            <span className="admin-search-input"><Search size={16} aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title or description" /></span>
          </label>
          <label className="admin-field"><span>Category</span><select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">All categories</option>{categories.map((category) => <option key={getRecordId(category)} value={getRecordId(category)}>{category.name || category.title}</option>)}</select></label>
          <label className="admin-field"><span>Published status</span><select value={publishedFilter} onChange={(event) => setPublishedFilter(event.target.value)}><option value="">All statuses</option><option value="true">Published</option><option value="false">Unpublished</option></select></label>
        </form>
        {loading ? (
          <p className="admin-muted" role="status">Loading events…</p>
        ) : items.length ? (
          <ul className="admin-content-card-grid">
            {items.map((item) => (
              <AdminContentCard
                key={getRecordId(item)}
                image={item.coverImage || item.image || item.imageUrl || item.url || (Array.isArray(item.galleryImages) && item.galleryImages[0])}
                fallbackImage={eventCategoryImages?.weddings}
                title={item.title}
                secondary={[categoryName(item.categoryId), item.shortDescription].filter((value) => value && value !== '—').join(' · ')}
                status={item.isPublished ? 'Published' : 'Unpublished'}
              >
                <button
                  type="button"
                  aria-label={`${item.isPublished ? 'Unpublish' : 'Publish'} ${item.title}`}
                  onClick={() => togglePublish(item)}
                >
                  {item.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{item.isPublished ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button type="button" aria-label={`Edit ${item.title}`} onClick={() => edit(item)}><Pencil size={15} /><span>Edit</span></button>
                <button type="button" aria-label={`Delete ${item.title}`} onClick={() => remove(item)}><Trash2 size={15} /><span>Delete</span></button>
              </AdminContentCard>
            ))}
          </ul>
        ) : (
          <p className="admin-empty-state">No individual events match these filters.</p>
        )}
      </section>

      {Object.keys(form).length > 0 && (
        <AdminModal labelledBy="admin-event-editor-heading" onClose={closeEditor}>{eventEditorPanel}</AdminModal>
      )}
    </section>
  )
}

export function AdminEvents() {
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState(query.get('tab') === 'events' ? 'events' : 'categories')
  const startWithNew = query.get('new') === '1'
  const [categories, setCategories] = useState([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [categoryError, setCategoryError] = useState('')

  useEffect(() => {
    if (tab !== 'events') return undefined
    let active = true
    setCategoryError('')
    apiRequest('/admin/events?limit=100')
      .then((data) => {
        if (active) setCategories(getList(data))
      })
      .catch((requestError) => {
        if (active) setCategoryError(pageError(requestError))
      })
    return () => { active = false }
  }, [tab])

  const manageCategory = (category) => {
    setSelectedCategoryId(getRecordId(category))
    setTab('events')
  }

  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Events management">
        <button type="button" role="tab" aria-selected={tab === 'categories'} onClick={() => setTab('categories')}>Event Categories</button>
        <button type="button" role="tab" aria-selected={tab === 'events'} onClick={() => { setSelectedCategoryId(''); setTab('events') }}>Individual Events</button>
      </div>
      {tab === 'categories' ? (
        <AdminCrud
          title="Event Categories"
          description="Manage existing event categories and preserve their current public routes."
          endpoint="/admin/events"
          fields={eventFields}
          singular="event category"
          plural="event categories"
          startWithNew={startWithNew}
          modalForNew
          cardImageField="coverImage"
          cardFallbackImages={eventCategoryImages}
          cardLegacyImages={legacyEventCategoryImages}
          cardStatus={(category) => category.isPublished ? 'Published' : 'Unpublished'}
          recordActions={(category) => (
            <button type="button" aria-label={`Manage events in ${category.name || category.title}`} onClick={() => manageCategory(category)}>
              <CalendarDays size={15} /> Manage Events
            </button>
          )}
        />
      ) : (
        <>
          <Notice error={categoryError} />
          <EventItemsManager categories={categories} initialCategoryId={selectedCategoryId} />
        </>
      )}
    </div>
  )
}

export function AdminMedia() {
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get('tab') || 'events-gallery')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [images, setImages] = useState([])
  const [imagesLoading, setImagesLoading] = useState(true)
  const [editingImage, setEditingImage] = useState(null)
  const [replacementFile, setReplacementFile] = useState(null)
  const [replacementPreview, setReplacementPreview] = useState('')
  const [savingReplacement, setSavingReplacement] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deletingId, setDeletingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const fileInputRef = useRef(null)
  const replacementInputRef = useRef(null)
  const autoSeededTabsRef = useRef(new Set())

  const listUrlForTab = (activeTab) => {
    if (activeTab === 'events-gallery') return '/admin/media/events-gallery'
    if (activeTab === 'home-gallery') return '/admin/media?placement=home-gallery&limit=100'
    return '/admin/media?limit=100'
  }

  const loadImages = useCallback(async (showLoading = true) => {
    if (showLoading) setImagesLoading(true)
    try {
      let list = getList(await apiRequest(listUrlForTab(tab)))
      if (
        list.length === 0
        && (tab === 'events-gallery' || tab === 'home-gallery')
        && !autoSeededTabsRef.current.has(tab)
      ) {
        autoSeededTabsRef.current.add(tab)
        const created = await ensureGalleryDefaults(tab).catch(() => 0)
        if (created > 0) {
          list = getList(await apiRequest(listUrlForTab(tab)))
        }
      }
      setImages(list)
      setError('')
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      if (showLoading) setImagesLoading(false)
    }
  }, [tab])

  useEffect(() => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setError('')
    setSuccess('')
    loadImages()
  }, [loadImages])

  useEffect(() => {
    if (!replacementPreview.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(replacementPreview)
  }, [replacementPreview])

  const loadDefaultPhotos = async () => {
    setSeeding(true)
    setError('')
    setSuccess('')
    try {
      const targetPlacement = tab === 'home-gallery' ? 'home-gallery' : 'events-gallery'
      const created = await ensureGalleryDefaults(targetPlacement)
      if (tab === 'all') {
        const extraHome = await ensureGalleryDefaults('home-gallery')
        const total = created + extraHome
        setSuccess(total > 0 ? `Loaded ${total} default gallery photos.` : 'All default gallery photos are already loaded.')
      } else {
        setSuccess(created > 0 ? `Loaded ${created} default gallery photos.` : 'All default gallery photos are already loaded.')
      }
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setSeeding(false)
    }
  }

  const upload = async (event) => {
    event.preventDefault()
    if (!file) {
      setError('Select an image to upload.')
      return
    }
    const formData = new FormData()
    formData.append('file', file)
    setUploading(true)
    setError('')
    setSuccess('')
    try {
      if (tab === 'events-gallery') {
        await apiRequest('/admin/media/upload/events-gallery', { method: 'POST', body: formData })
        setSuccess('Image uploaded successfully to Events Gallery.')
      } else if (tab === 'home-gallery') {
        formData.append('galleryPlacement', 'home-gallery')
        await apiRequest('/admin/media/upload', { method: 'POST', body: formData })
        setSuccess('Image uploaded successfully to Homepage Gallery.')
      } else {
        await apiRequest('/admin/media/upload', { method: 'POST', body: formData })
        setSuccess('Image uploaded successfully to Media Library.')
      }
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setUploading(false)
    }
  }

  const togglePublish = async (image) => {
    const id = getRecordId(image)
    const nextPublished = !image.isPublished
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/media/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { isPublished: nextPublished },
      })
      setSuccess(`Image ${nextPublished ? 'published' : 'unpublished'}.`)
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const togglePlacement = async (image, placement) => {
    const id = getRecordId(image)
    const current = Array.isArray(image.galleryPlacements) ? image.galleryPlacements : []
    const nextPlacements = current.includes(placement)
      ? current.filter((p) => p !== placement)
      : [...current, placement]
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/media/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { galleryPlacements: nextPlacements, isPublished: nextPlacements.length > 0 ? true : image.isPublished },
      })
      setSuccess('Gallery placement updated.')
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    }
  }

  const editImage = (image) => {
    setEditingImage(image)
    setReplacementFile(null)
    setReplacementPreview('')
    setError('')
    setSuccess('')
  }

  const closeEditor = () => {
    if (savingReplacement) return
    setEditingImage(null)
    setReplacementFile(null)
    setReplacementPreview('')
  }

  const saveReplacement = async (event) => {
    event.preventDefault()
    if (!editingImage || !replacementFile) return
    const id = getRecordId(editingImage)
    const formData = new FormData()
    formData.append('file', replacementFile)
    setSavingReplacement(true)
    setError('')
    setSuccess('')
    try {
      if (tab === 'events-gallery' && (editingImage.galleryPlacements || []).includes('events-gallery')) {
        const updated = await apiRequest(`/admin/media/events-gallery/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: formData,
        })
        setImages((current) => current.map((image) => (
          getRecordId(image) === id ? { ...image, ...updated } : image
        )))
        setSuccess(updated.warnings?.length
          ? `Image updated successfully. ${updated.warnings.join(' ')}`
          : 'Image updated successfully.')
      } else {
        const uploaded = await apiRequest('/admin/media/upload', { method: 'POST', body: formData })
        await apiRequest(`/admin/media/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { url: uploaded.url, filename: uploaded.filename, mimeType: uploaded.mimeType, size: uploaded.size },
        })
        if (uploaded.id && uploaded.id !== id) {
          await apiRequest(`/admin/media/${encodeURIComponent(uploaded.id)}`, { method: 'DELETE' }).catch(() => null)
        }
        setSuccess('Image updated successfully.')
      }
      setEditingImage(null)
      setReplacementFile(null)
      setReplacementPreview('')
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setSavingReplacement(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const id = getRecordId(deleteTarget)
    setDeletingId(id)
    setError('')
    setSuccess('')
    try {
      const deleteUrl = tab === 'events-gallery' && (deleteTarget.galleryPlacements || []).includes('events-gallery')
        ? `/admin/media/events-gallery/${encodeURIComponent(id)}`
        : `/admin/media/${encodeURIComponent(id)}`
      const result = await apiRequest(deleteUrl, { method: 'DELETE' })
      setImages((current) => current.filter((image) => getRecordId(image) !== id))
      setDeleteTarget(null)
      setSuccess(result?.warnings?.length
        ? `Image deleted successfully. ${result.warnings.join(' ')}`
        : 'Image deleted successfully.')
      await loadImages(false)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setDeletingId('')
    }
  }

  const pageTitle = tab === 'home-gallery'
    ? 'Homepage Gallery'
    : tab === 'all'
      ? 'All Uploaded Media'
      : 'Events Gallery'

  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Gallery management">
        <button type="button" role="tab" aria-selected={tab === 'events-gallery'} onClick={() => setTab('events-gallery')}>Events Gallery</button>
        <button type="button" role="tab" aria-selected={tab === 'home-gallery'} onClick={() => setTab('home-gallery')}>Homepage Gallery</button>
        <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>All Media</button>
      </div>
      <PageIntro
        eyebrow="GALLERY & MEDIA"
        title={pageTitle}
        description={
          tab === 'home-gallery'
            ? 'Manage the 5 featured photographs shown in the Our Gallery section on the homepage.'
            : tab === 'all'
              ? 'View all uploaded images and assign them to the Homepage Gallery or Events Gallery.'
              : 'Manage the photographs displayed in the Events Gallery carousel on the Our Works page.'
        }
        actions={
          <button type="button" className="admin-secondary-button" onClick={loadDefaultPhotos} disabled={seeding}>
            {seeding ? 'Loading defaults…' : 'Load defaults'}
          </button>
        }
      />
      <Notice error={error} success={success} />
      <section className="admin-event-upload">
        <form onSubmit={upload}>
          <input
            ref={fileInputRef}
            className="admin-event-upload-input"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif,.avif,.jfif,image/*"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null)
              setError('')
              setSuccess('')
            }}
            aria-label="Select event image"
          />
          <button
            className="admin-secondary-button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload size={16} /> Select Image
          </button>
          <p className="admin-event-upload-filename" aria-live="polite">
            {file ? file.name : 'JPG, JPEG, PNG or WebP'}
          </p>
          <button className="admin-primary-button" type="submit" disabled={uploading || !file}>
            {uploading ? <><LoaderCircle className="admin-upload-spinner" size={16} /> Uploading…</> : <><Upload size={16} /> Upload Image</>}
          </button>
        </form>
      </section>
      <section className="admin-gallery-management" aria-labelledby="admin-gallery-heading">
        <h2 id="admin-gallery-heading">{pageTitle} ({images.length})</h2>
        {imagesLoading ? (
          <LoadingLine />
        ) : images.length ? (
          <ul className="admin-gallery-grid">
            {images.map((image) => {
              const id = getRecordId(image)
              const placements = Array.isArray(image.galleryPlacements) ? image.galleryPlacements : []
              return (
                <li className="admin-gallery-card" key={id}>
                  <div className="admin-gallery-preview">
                    <span aria-hidden="true">Image unavailable</span>
                    <img
                      key={image.url}
                      src={resolveMediaUrl(image.url)}
                      alt={image.altText || image.title || 'Uploaded gallery image'}
                      loading="lazy"
                      onError={(event) => { event.currentTarget.style.display = 'none' }}
                    />
                  </div>
                  {(image.title || tab === 'all') && (
                    <div style={{ padding: '10px 12px 0', fontSize: '13px' }}>
                      <strong style={{ display: 'block', color: 'var(--masha-color-primary)' }}>
                        {image.title || image.filename || 'Gallery Photo'}
                      </strong>
                      {tab === 'all' && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px', fontSize: '12px' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={placements.includes('events-gallery')}
                              onChange={() => togglePlacement(image, 'events-gallery')}
                            />
                            Events
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={placements.includes('home-gallery')}
                              onChange={() => togglePlacement(image, 'home-gallery')}
                            />
                            Home
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="admin-gallery-actions">
                    <button
                      className="admin-secondary-button"
                      type="button"
                      onClick={() => togglePublish(image)}
                    >
                      {image.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                      {image.isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button className="admin-secondary-button" type="button" onClick={() => editImage(image)}>
                      <Pencil size={15} /> Edit
                    </button>
                    <button className="admin-danger-link" type="button" onClick={() => {
                      setDeleteTarget(image)
                      setError('')
                      setSuccess('')
                    }}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="admin-muted">No images in this gallery view yet.</p>
        )}
      </section>
      {editingImage && (
        <AdminModal className="admin-gallery-modal" labelledBy="admin-gallery-edit-title" onClose={closeEditor}>
          <form className="admin-gallery-dialog" onSubmit={saveReplacement}>
            <h2 id="admin-gallery-edit-title">Replace Gallery Image</h2>
            <Notice error={error} />
            <div className="admin-gallery-dialog-preview">
              <img
                src={replacementPreview || resolveMediaUrl(editingImage.url)}
                alt={replacementPreview ? 'Selected replacement preview' : 'Current Events Gallery image'}
              />
            </div>
            <input
              ref={replacementInputRef}
              className="admin-event-upload-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.gif,.avif,.jfif,image/*"
              aria-label="Select replacement image"
              onChange={(event) => {
                const selected = event.target.files?.[0] || null
                setReplacementFile(selected)
                setReplacementPreview(selected ? URL.createObjectURL(selected) : '')
                setError('')
                setSuccess('')
                event.target.value = ''
              }}
            />
            <button
              className="admin-secondary-button"
              type="button"
              onClick={() => replacementInputRef.current?.click()}
              disabled={savingReplacement}
            >
              <Upload size={15} /> Replace Image
            </button>
            {replacementFile && <p className="admin-event-upload-filename">{replacementFile.name}</p>}
            <div className="admin-gallery-dialog-actions">
              <button className="admin-secondary-button" type="button" onClick={closeEditor} disabled={savingReplacement} data-admin-modal-close>
                Cancel
              </button>
              <button className="admin-primary-button" type="submit" disabled={!replacementFile || savingReplacement}>
                {savingReplacement
                  ? <><LoaderCircle className="admin-upload-spinner" size={16} /> Saving…</>
                  : 'Save Changes'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
      {deleteTarget && (
        <AdminModal
          className="admin-gallery-modal admin-gallery-modal--confirm"
          labelledBy="admin-gallery-delete-title"
          onClose={() => {
            if (!deletingId) setDeleteTarget(null)
          }}
        >
          <div className="admin-gallery-dialog">
            <h2 id="admin-gallery-delete-title">Delete Gallery Image</h2>
            <Notice error={error} />
            <p>Are you sure you want to delete this image from the Events Gallery?</p>
            <div className="admin-gallery-dialog-actions">
              <button
                className="admin-secondary-button"
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(deletingId)}
                data-admin-modal-close
              >
                Cancel
              </button>
              <button className="admin-primary-button admin-gallery-delete-confirm" type="button" onClick={confirmDelete} disabled={Boolean(deletingId)}>
                {deletingId
                  ? <><LoaderCircle className="admin-upload-spinner" size={16} /> Deleting…</>
                  : <><Trash2 size={15} /> Delete Image</>}
              </button>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  )
}


const customizationEventTypeFields = [
  field('name', 'Event type name', 'text', { required: true }),
  field('description', 'Short description', 'textarea', { wide: true, maxLength: 500 }),
  field('image', 'Image', 'media', { wide: true }),
  field('displayOrder', 'Display order', 'number', { min: 0, defaultValue: 0 }),
  field('isAvailable', 'Available', 'checkbox', { defaultValue: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const customizationPricingOptions = [
  { value: 'per-person', label: 'Per guest / person' },
  { value: 'per-unit', label: 'Per unit' },
  { value: 'fixed', label: 'Fixed event price' },
  { value: 'per-hour', label: 'Per hour' },
  { value: 'quote', label: 'Price on request (Quote)' },
]

const customizationFoodFields = [
  field('name', 'Dish name', 'text', { required: true }),
  field('description', 'Short description', 'textarea', { wide: true, maxLength: 500 }),
  field('category', 'Dish category', 'select', {
    required: true,
    defaultValue: 'starters',
    options: defaultFoodCategories.filter((c) => c.id !== 'all').map((c) => ({ value: c.id, label: c.name })),
  }),
  field('dietary', 'Dietary type', 'select', {
    required: true,
    defaultValue: 'vegetarian',
    options: [
      { value: 'vegetarian', label: 'Vegetarian' },
      { value: 'non-vegetarian', label: 'Non-vegetarian' },
      { value: 'all', label: 'All menus' },
    ],
  }),
  field('pricingType', 'Pricing model', 'select', { required: true, defaultValue: 'per-person', options: customizationPricingOptions }),
  field('price', 'Price (INR)', 'number', { min: 0, defaultValue: 0 }),
  field('unitLabel', 'Unit label (e.g. guest, plate)', 'text', { defaultValue: 'guest' }),
  field('image', 'Image', 'media', { wide: true }),
  field('displayOrder', 'Display order', 'number', { min: 0, defaultValue: 0 }),
  field('isAvailable', 'Available', 'checkbox', { defaultValue: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const customizationServiceFields = [
  field('name', 'Option name', 'text', { required: true }),
  field('description', 'Short description', 'textarea', { wide: true, maxLength: 500 }),
  field('pricingType', 'Pricing model', 'select', { required: true, defaultValue: 'fixed', options: customizationPricingOptions }),
  field('price', 'Price (INR)', 'number', { min: 0, defaultValue: 0 }),
  field('unitLabel', 'Unit label (e.g. event, guest, hour)', 'text', { defaultValue: 'event' }),
  field('defaultQuantity', 'Default quantity / staff', 'number', { min: 1, defaultValue: 1 }),
  field('defaultHours', 'Default hours (if hourly)', 'number', { min: 1, defaultValue: 1 }),
  field('image', 'Image', 'media', { wide: true }),
  field('displayOrder', 'Display order', 'number', { min: 0, defaultValue: 0 }),
  field('isAvailable', 'Available', 'checkbox', { defaultValue: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const CUSTOMIZATION_DEFAULTS_BY_SECTION = {
  'event-type': defaultEventTypes.map((item, index) => ({
    section: 'event-type',
    name: item.name,
    slug: item.id,
    description: item.description,
    image: item.image || '',
    isAvailable: true,
    isPublished: true,
    displayOrder: index,
  })),
  food: defaultFoodItems.map((item, index) => ({
    section: 'food',
    name: item.name,
    slug: item.id,
    description: item.description,
    category: item.category,
    dietary: item.dietary,
    pricingType: item.pricingType,
    price: item.price ?? 0,
    unitLabel: item.unitLabel || 'guest',
    image: typeof item.image === 'string' ? item.image : '',
    isAvailable: item.isAvailable !== false,
    isPublished: true,
    displayOrder: index,
  })),
  catering: defaultCateringOptions.map((item, index) => ({
    section: 'catering',
    name: item.name,
    slug: item.id,
    description: item.description,
    pricingType: item.pricingType,
    price: item.price ?? 0,
    unitLabel: item.unitLabel || 'event',
    defaultQuantity: item.defaultQuantity ?? 1,
    defaultHours: item.defaultHours ?? 1,
    image: typeof item.image === 'string' ? item.image : '',
    isAvailable: item.isAvailable !== false,
    isPublished: true,
    displayOrder: index,
  })),
  additional: defaultAdditionalServices.map((item, index) => ({
    section: 'additional',
    name: item.name,
    slug: item.id,
    description: item.description,
    pricingType: item.pricingType,
    price: item.price ?? 0,
    unitLabel: item.unitLabel || 'event',
    defaultQuantity: item.defaultQuantity ?? 1,
    defaultHours: item.defaultHours ?? 1,
    image: typeof item.image === 'string' ? item.image : '',
    isAvailable: item.isAvailable !== false,
    isPublished: true,
    displayOrder: index,
  })),
}

export function AdminCustomization() {
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get('tab') || 'event-type')
  const [importing, setImporting] = useState(false)
  const [seedVersion, setSeedVersion] = useState(0)
  const autoSeededRef = useRef(false)

  useEffect(() => {
    if (autoSeededRef.current) return
    autoSeededRef.current = true
    let active = true
    const sections = ['event-type', 'food', 'catering', 'additional']
    Promise.all(
      sections.map(async (section) => {
        const res = await apiRequest(`/admin/customization-options?section=${section}&limit=1`)
        return { section, empty: getList(res).length === 0 }
      }),
    )
      .then(async (statuses) => {
        if (!active) return
        const emptySections = statuses.filter((s) => s.empty).map((s) => s.section)
        if (!emptySections.length) return
        setImporting(true)
        let createdAny = false
        for (const section of emptySections) {
          for (const entry of CUSTOMIZATION_DEFAULTS_BY_SECTION[section] || []) {
            if (!active) break
            try {
              await apiRequest('/admin/customization-options', { method: 'POST', body: entry })
              createdAny = true
            } catch {
              // Skip individual item errors and continue seeding remaining items
            }
          }
        }
        if (active && createdAny) setSeedVersion((v) => v + 1)
      })
      .catch(() => null)
      .finally(() => {
        if (active) setImporting(false)
      })
    return () => { active = false }
  }, [])

  const importDefaultsForSection = async (section, { items, reload, setError, setSuccess }) => {
    const defaults = CUSTOMIZATION_DEFAULTS_BY_SECTION[section] || []
    const existingSlugs = new Set(items.map((entry) => entry.slug))
    const missing = defaults.filter((entry) => !existingSlugs.has(entry.slug))
    if (!missing.length) {
      setSuccess('All default options for this section are already imported.')
      return
    }
    setImporting(true)
    setError('')
    setSuccess('')
    let createdCount = 0
    let lastError = null
    try {
      for (const entry of missing) {
        try {
          await apiRequest('/admin/customization-options', { method: 'POST', body: entry })
          createdCount += 1
        } catch (itemError) {
          if (itemError?.status !== 409) lastError = itemError
        }
      }
      if (createdCount > 0) {
        setSuccess(`Imported ${createdCount} default ${createdCount === 1 ? 'option' : 'options'}.`)
        await reload()
      } else if (lastError) {
        setError(pageError(lastError))
      } else {
        setSuccess('All default options for this section are already imported.')
      }
    } finally {
      setImporting(false)
    }
  }

  const formatOptionSecondary = (item) => {
    const parts = []
    if (item.category) {
      const cat = defaultFoodCategories.find((c) => c.id === item.category)
      parts.push(cat?.name || item.category)
    }
    if (item.dietary && item.section === 'food') parts.push(item.dietary)
    if (item.pricingType === 'quote') parts.push('Price on request')
    else if (item.price !== undefined && item.price !== null) {
      parts.push(`₹${Number(item.price).toLocaleString('en-IN')}${item.unitLabel ? ` / ${item.unitLabel}` : ''}`)
    }
    return parts.join(' · ')
  }

  const renderImportAction = (section) => ({ items, reload, setError, setSuccess }) => (
    <button
      type="button"
      className="admin-secondary-button"
      disabled={importing}
      onClick={() => importDefaultsForSection(section, { items, reload, setError, setSuccess })}
    >
      {importing ? 'Importing…' : 'Load defaults'}
    </button>
  )

  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Customization management">
        <button type="button" role="tab" aria-selected={tab === 'event-type'} onClick={() => setTab('event-type')}>Event Types</button>
        <button type="button" role="tab" aria-selected={tab === 'food'} onClick={() => setTab('food')}>Menu Dishes</button>
        <button type="button" role="tab" aria-selected={tab === 'catering'} onClick={() => setTab('catering')}>Catering Services</button>
        <button type="button" role="tab" aria-selected={tab === 'additional'} onClick={() => setTab('additional')}>Add-ons</button>
        <button type="button" role="tab" aria-selected={tab === 'enquiries'} onClick={() => setTab('enquiries')}>Customization Enquiries</button>
      </div>

      {tab === 'event-type' && (
        <AdminCrud
          key={`custom-event-type-${seedVersion}`}
          title="Customization event types"
          description="Add, edit, publish, or remove event occasions shown in Step 1 of the Customization builder."
          endpoint="/admin/customization-options"
          listEndpoint="/admin/customization-options?section=event-type&limit=100"
          fixedPayload={{ section: 'event-type' }}
          fields={customizationEventTypeFields}
          singular="event type"
          modalForNew
          cardImageField="image"
          cardSecondary={(item) => item.description || ''}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
          extraActions={renderImportAction('event-type')}
        />
      )}

      {tab === 'food' && (
        <AdminCrud
          key={`custom-food-${seedVersion}`}
          title="Customization menu dishes"
          description="Manage customizable dishes, dietary tags, and per-guest pricing shown in Step 3."
          endpoint="/admin/customization-options"
          listEndpoint="/admin/customization-options?section=food&limit=100"
          fixedPayload={{ section: 'food' }}
          fields={customizationFoodFields}
          singular="menu dish"
          plural="menu dishes"
          modalForNew
          cardImageField="image"
          cardSecondary={formatOptionSecondary}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
          extraActions={renderImportAction('food')}
        />
      )}

      {tab === 'catering' && (
        <AdminCrud
          key={`custom-catering-${seedVersion}`}
          title="Customization catering services"
          description="Manage catering service options and pricing models shown in Step 4."
          endpoint="/admin/customization-options"
          listEndpoint="/admin/customization-options?section=catering&limit=100"
          fixedPayload={{ section: 'catering' }}
          fields={customizationServiceFields}
          singular="catering option"
          modalForNew
          cardImageField="image"
          cardSecondary={formatOptionSecondary}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
          extraActions={renderImportAction('catering')}
        />
      )}

      {tab === 'additional' && (
        <AdminCrud
          key={`custom-additional-${seedVersion}`}
          title="Customization add-ons"
          description="Manage optional finishing touches and add-on pricing shown in Step 5."
          endpoint="/admin/customization-options"
          listEndpoint="/admin/customization-options?section=additional&limit=100"
          fixedPayload={{ section: 'additional' }}
          fields={customizationServiceFields}
          singular="add-on option"
          modalForNew
          cardImageField="image"
          cardSecondary={formatOptionSecondary}
          cardStatus={(item) => item.isPublished ? 'Published' : 'Unpublished'}
          extraActions={renderImportAction('additional')}
        />
      )}

      {tab === 'enquiries' && (
        <AdminEnquiries
          sourceFilter="customization"
          pageEyebrow="CUSTOMIZATION ENQUIRIES"
          pageTitle="Customization enquiries"
          pageDescription="View, track, and manage custom event plans submitted from the Customization page."
        />
      )}
    </div>
  )
}
