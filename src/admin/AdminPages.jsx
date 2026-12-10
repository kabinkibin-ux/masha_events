import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { CalendarDays, Download, Eye, EyeOff, LoaderCircle, Pencil, Play, Plus, RefreshCw, Search, Trash2, Upload, Video } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import AdminMediaPicker, { AdminMediaMultiPicker } from './AdminMediaPicker.jsx'
import AdminContentCard from './AdminContentCard.jsx'
import AdminOurWorks, { loadPortfolioRecords } from './AdminOurWorks.jsx'
import { foodPreferences, optionGroups, serviceGroups, counterGroups, resolveOptionGroup } from '../../server/src/lib/customizationRules.js'
import { formatPaise, packagePriceParts, priceUnits, validPaise } from '../../server/src/lib/eventPricing.js'
import { defaultPackages } from '../../server/src/lib/defaultPackages.js'
import { demoGroupRates } from '../../server/src/lib/demoPricing.js'
import EventQuoteSummary from '../components/EventQuoteSummary.jsx'
import {
  eventCategoryImages,
  serviceImages,
} from '../services/defaultImageAssets.js'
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
      setDashboard(await apiRequest('/admin/dashboard'))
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
    { label: 'Services', count: stats.services, href: '/admin/services', action: 'Manage' },
    { label: 'Pricing packages', count: defaultPackages.length, href: '/admin/services?tab=pricing', action: 'Manage' },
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
          <Link to="/admin/services?new=1">+ Service</Link>
          <Link to="/admin/services?tab=pricing">Manage Package Pricing</Link>
        </section>
      )}
    </>
  )
}

const enquiryStatuses = ['New', 'Contacted', 'Quoted', 'Confirmed', 'Completed', 'Cancelled']

function CustomizationEnquiryDetails({ plan }) {
  const meals = plan.meals || (plan.meal ? [plan.meal] : [])
  const includedDishIds = new Set(meals.flatMap(({ dishes }) => dishes.map(({ id }) => id)))
  const serviceText = (services) => services.map(({ name, level, items }) => [
    name,
    level && level !== 'Included' ? `(${level})` : '',
    items.length ? `· ${items.map((item) => item.name).join(', ')}` : '',
  ].filter(Boolean).join(' '))
  const groups = [
    ['Contact preference', [plan.contactMethod]],
    ['Venue and serving time', [plan.location, plan.servingTime]],
    ['Selected package', [plan.packageName]],
    ['Food menu', [foodPreferences[plan.foodPreference], ...meals.flatMap(({ name, dishes }) => [name, ...dishes.map((dish) => dish.name)]),
      ...(plan.dishes || []).filter(({ id }) => !includedDishIds.has(id)).map(({ name }) => name), plan.foodNotes]],
    ['Included services', serviceText(plan.included.filter(({ id }) => !id.endsWith('-counter')))],
    ['Optional add-ons', serviceText(plan.addOns.filter(({ id }) => !id.endsWith('-counter')))],
    ['Service upgrades', serviceText(plan.upgrades)],
    ['Counter preferences', serviceText(plan.counters.map((counter) => ({
      ...counter, level: counter.included ? 'In package' : 'Optional add-on',
    })))],
    ['Special requirements', [plan.eventNotes, plan.staffNotes, plan.serviceNotes, plan.counterNotes, plan.instructions]],
  ]

  return groups.map(([title, entries]) => (
    <section className="admin-enquiry-message" key={title}>
      <h3>{title}</h3>
      {entries.some(Boolean) ? <ul>{entries.filter(Boolean).map((entry, index) => <li key={index}>{entry}</li>)}</ul> : <p>None</p>}
    </section>
  ))
}

const displayEnquiryStatus = (status) => {
  const value = String(status || 'new').toLowerCase()
  const match = enquiryStatuses.find((item) => item.toLowerCase() === value)
  return match || enquiryStatuses[0]
}

function AdminCustomizationEnquiries() {
  return <AdminEnquiries sourceFilter="customization" pageEyebrow="CUSTOMIZATION ENQUIRIES"
    pageTitle="Customization enquiries" pageDescription="Review custom event plans and manage their status." />
}

export function AdminEventEnquiries() {
  const [query, setQuery] = useSearchParams()
  const customization = query.get('tab') === 'customization'

  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Enquiry views">
        <button type="button" role="tab" aria-selected={!customization} onClick={() => setQuery({})}>All Enquiries</button>
        <button type="button" role="tab" aria-selected={customization} onClick={() => setQuery({ tab: 'customization' })}>
          Customization Enquiries
        </button>
      </div>
      {customization ? <AdminCustomizationEnquiries /> : <AdminEnquiries />}
    </div>
  )
}

function AdminEnquiries({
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
  const [exporting, setExporting] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)
  const listRequest = useRef(0)

  const enquiryQuery = useCallback(() => {
    const query = new URLSearchParams()
    if (search.trim()) query.set('search', search.trim())
    if (sourceFilter) query.set('source', sourceFilter)
    Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key, value) })
    return query
  }, [search, filters, sourceFilter])

  const load = useCallback(async () => {
    const request = ++listRequest.current
    setLoading(true)
    setError('')
    const query = enquiryQuery()
    query.set('page', String(page))
    query.set('limit', '20')
    try {
      const data = await apiRequest(`/admin/enquiries?${query}`)
      if (request !== listRequest.current) return
      const pages = Math.max(1, Number(data?.pages || data?.totalPages) || 1)
      if (page > pages) setPage(pages)
      setItems(getList(data))
      setTotalPages(pages)
    } catch (requestError) {
      if (request === listRequest.current) setError(pageError(requestError))
    } finally {
      if (request === listRequest.current) setLoading(false)
    }
  }, [page, enquiryQuery])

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

  const downloadPdf = async (item) => {
    const id = getRecordId(item)
    setDownloadingId(id)
    setError('')
    try {
      const pdf = await apiRequest(`/admin/enquiries/${encodeURIComponent(id)}/pdf`, { responseType: 'pdf' })
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = `event-enquiry-${id}.pdf`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setDownloadingId(null)
    }
  }

  const exportCsv = async () => {
    setExporting(true)
    setError('')
    try {
      const records = await loadPricingRecords(`/admin/enquiries?${enquiryQuery()}`)
      const columns = ['name', 'phone', 'email', 'eventType', 'eventDate', 'guestCount', 'status', 'createdAt', 'requirements']
      const quote = (value) => {
        const text = String(value ?? '')
        const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text) ? `'${text}` : text
        return `"${safe.replaceAll('"', '""')}"`
      }
      const csv = [columns.join(','), ...records.map((item) => columns.map((key) => quote(item[key])).join(','))].join('\r\n')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'event-enquiries.csv'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageIntro
        eyebrow={selected ? 'CUSTOMER ENQUIRY DETAILS' : pageEyebrow}
        title={selected ? selected.name || 'Customer enquiry' : pageTitle}
        description={selected ? '' : pageDescription}
        actions={selected
          ? <button className="admin-secondary-button" type="button" onClick={() => { setSelected(null); setNotes(''); setSuccess('') }}>Back to enquiries</button>
          : <button className="admin-secondary-button" type="button" onClick={exportCsv} disabled={!items.length || exporting}><Download size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}</button>}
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

          {selected.customization ? (
            <>
              <CustomizationEnquiryDetails plan={selected.customization} />
              <EventQuoteSummary quotation={selected.customization.quotation} itemized />
            </>
          ) : (
            <section className="admin-enquiry-message">
              <h3>Original customer message:</h3>
              <p>{selected.requirements || 'No additional message was provided.'}</p>
            </section>
          )}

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
            <label className="admin-field admin-filter-search"><span>Search enquiries</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Name, phone, email…" /></label>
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
                        <button type="button" disabled={downloadingId !== null} onClick={() => downloadPdf(item)}
                          aria-label={`Download PDF for ${item.name || item.customerName || 'this enquiry'}`}>
                          <Download size={16} aria-hidden="true" /> {downloadingId === getRecordId(item) ? 'Downloading…' : 'PDF'}
                        </button>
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
  const reviewRequest = useRef(0)

  const load = useCallback(async () => {
    const request = ++reviewRequest.current
    setLoading(true)
    setError('')
    try {
      const query = status ? `?status=${encodeURIComponent(status)}` : ''
      const records = await loadPricingRecords(`/admin/reviews${query}`)
      if (request === reviewRequest.current) setItems(records)
    } catch (requestError) {
      if (request === reviewRequest.current) setError(pageError(requestError))
    } finally {
      if (request === reviewRequest.current) setLoading(false)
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
      <PageIntro eyebrow="CUSTOMER FEEDBACK" title="Customer reviews" description="New text reviews appear here as Pending. Publish them to show them on the homepage, or use Hide to remove them from public view." />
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
              )) : !error && <p className="admin-empty-state">{status ? 'No reviews found for this status.' : 'No customer reviews have been submitted yet.'}</p>}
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
  cardImageField,
  cardFallbackImages,
  cardSecondary,
  cardStatus,
  cardOnlyWithImage = false,
  fixedRecords = false,
  optionGroupsFilter,
}) {
  const fetchEndpoint = listEndpoint || endpoint
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (optionGroupsFilter) {
        const lists = await Promise.all(['catering', 'additional'].map((section) => (
          loadPricingRecords(`/admin/customization-options?section=${section}`)
        )))
        setItems(lists.flat().map((item) => ({ ...item, category: resolveOptionGroup(item) }))
          .filter((item) => optionGroupsFilter.some(({ id }) => id === item.category)))
      } else {
        setItems(fixedRecords ? getList(await apiRequest(fetchEndpoint)) : await loadPricingRecords(fetchEndpoint))
      }
    } catch (requestError) {
      setError(pageError(requestError))
    } finally {
      setLoading(false)
    }
  }, [fetchEndpoint, fixedRecords, optionGroupsFilter])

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
      if (entry.type === 'money') return [entry.name, value == null ? '' : value / 100]
      if (entry.type === 'multi') return [entry.name, value ?? []]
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
    const entry = fields.find(({ name }) => name === fieldName)
    setForm((current) => ({ ...current, [fieldName]: value, ...entry?.dependentValues?.(current, value) }))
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
        if (entry.type === 'number') value = value === '' ? (entry.nullable ? null : undefined) : Number(value)
        if (entry.type === 'money') value = value === '' || value === undefined ? null : Math.round(Number(value) * 100)
        if (entry.type === 'multi') value = Array.isArray(value) ? value : []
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
  const secondary = (item) => cardSecondary?.(item) ?? (item.description || item.eventType || item.category || item.status || '')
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
            {!fixedRecords && fields.some((f) => f.name === 'isPublished') && (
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
            {!fixedRecords && <button type="button" aria-label={`Delete ${displayName(item)}`} onClick={() => remove(item)}><Trash2 size={15} /></button>}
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
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">{editing ? 'EDIT RECORD' : 'NEW RECORD'}</p><h3 id="admin-crud-editor-heading">{editing ? `Edit ${fixedRecords ? displayName(editing) : singular}` : `Add ${singular}`}</h3></div><button className="admin-text-button" data-admin-modal-close={editorIsModal ? 'true' : undefined} type="button" onClick={closeEditor}>{editorIsModal ? 'Close' : 'Cancel'}</button></div>
      <Notice error={error} />
      <form className="admin-form" onSubmit={save}>
        {fields.filter((entry) => (editing || !entry.editOnly) && (!entry.when || entry.when(form))).map((entry) => (
          entry.type === 'checkbox' ? (
            <label className="admin-check-field" key={entry.name}><input type="checkbox" checked={Boolean(form[entry.name])} onChange={(event) => handleFieldChange(entry.name, event.target.checked)} /><span>{entry.label}</span></label>
          ) : entry.type === 'media' ? (
            <div className={`admin-field${entry.wide ? ' admin-field--wide' : ''}`} key={entry.name}>
              <AdminMediaPicker
                label={entry.label || 'Select Image'}
                uploadEndpoint={entry.uploadEndpoint}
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
              ) : entry.type === 'multi' ? (
                <select multiple size={8} value={form[entry.name] || []} required={entry.required}
                  onChange={(event) => handleFieldChange(entry.name, Array.from(event.target.selectedOptions, (option) => option.value))}>
                  {entry.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              ) : entry.type === 'select' ? (
                <select value={form[entry.name] ?? ''} required={entry.required} onChange={(event) => handleFieldChange(entry.name, event.target.value)}><option value="">Select…</option>{(entry.optionsFor?.(form) ?? entry.options)?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
              ) : (
                <input type={['number', 'money'].includes(entry.type) ? 'number' : 'text'} step={entry.type === 'money' ? '0.01' : undefined} min={entry.type === 'money' ? 0 : entry.min} max={entry.type === 'money' ? 10000000 : entry.max} maxLength={entry.maxLength} required={entry.required} placeholder={entry.placeholder || ''} value={form[entry.name] ?? ''} onChange={(event) => handleFieldChange(entry.name, event.target.value)} />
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
        actions={!fixedRecords && (
          <button className="admin-primary-button" type="button" onClick={startNew}>
            <Plus size={17} /> {addLabel || `Add ${singular}`}
          </button>
        )}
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
                      {!fixedRecords && fields.some((f) => f.name === 'isPublished') && (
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
                      {!fixedRecords && <button type="button" aria-label={`Delete ${displayName(item)}`} onClick={() => remove(item)}><Trash2 size={15} /><span>Delete</span></button>}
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

const serviceFields = [
  field('name', 'Service name', 'text', { required: true }),
  field('description', 'Description', 'textarea', { wide: true, maxLength: 1500 }),
  field('details', 'Service details (comma-separated)', 'list', { wide: true }),
  field('image', 'Service Image', 'media', { wide: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const pricingFields = [
  field('image', 'Package photograph', 'media', { wide: true }),
  field('priceMethod', 'Pricing method', 'select', { options: [
    { value: 'per-guest', label: 'Per guest' }, { value: 'per-event', label: 'Fixed event price' },
    { value: 'combined', label: 'Per guest plus fixed event charges' },
  ] }),
  field('guestPaise', 'Starting price per guest (₹)', 'money', {
    required: true,
    when: ({ priceMethod }) => ['per-guest', 'combined'].includes(priceMethod),
  }),
  field('eventPaise', 'Fixed event charge (₹)', 'money', {
    required: true,
    when: ({ priceMethod }) => ['per-event', 'combined'].includes(priceMethod),
  }),
  field('mealAllowancePaise', 'Included meal allowance per guest (₹)', 'money', { placeholder: 'Defaults to the included bundle rate' }),
  field('minimumGuests', 'Minimum guests', 'number', { min: 1, max: 100000, nullable: true }),
  field('isPublished', 'Available for customization', 'checkbox', { defaultValue: true }),
]

async function loadPricingRecords(endpoint) {
  const records = []
  for (let page = 1; ; page += 1) {
    const [path, search] = endpoint.split('?')
    const query = new URLSearchParams(search)
    query.set('limit', '100')
    query.set('page', String(page))
    const batch = getList(await apiRequest(`${path}?${query}`))
    records.push(...batch)
    if (batch.length < 100) return records
  }
}

function CataloguePricingPanel({ kind }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    loadPricingRecords(kind === 'packages' ? '/admin/meal-bundles' : '/admin/menu')
      .then((items) => { if (active) setRecords(items) })
      .catch((failure) => { if (active) setError(pageError(failure)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [kind])

  if (loading) return <LoadingLine />
  if (error) return <Notice error={error} />

  const options = records.map((item) => ({ value: getRecordId(item), label: item.foodType ? `${item.name} (${item.foodType})` : item.name }))
  const fields = kind === 'packages'
    ? [
      ...pricingFields,
      field('includedServiceIds', 'Included services and counters', 'multi', {
        wide: true, options: optionGroups.map(({ id, name }) => ({ value: id, label: name })),
      }),
      field('eligibleBundleIds', 'Eligible meal bundles', 'multi', {
        wide: true, options,
        dependentValues: (current, ids) => ({ defaultBundleId: ids.includes(current.defaultBundleId) ? current.defaultBundleId : '' }),
      }),
      field('defaultBundleId', 'Default meal bundle', 'select', {
        optionsFor: ({ eligibleBundleIds }) => options.filter(({ value }) => eligibleBundleIds?.includes(value)),
      }),
    ]
    : [
      field('name', 'Bundle name', 'text', { required: true }),
      field('description', 'Short description', 'textarea', { wide: true, maxLength: 500, required: true }),
      field('image', 'Meal photograph', 'media', { wide: true }),
      field('dietary', 'Meal classification', 'select', { required: true, options: [
        { value: 'vegetarian', label: 'Vegetarian' }, { value: 'non-vegetarian', label: 'Non-Vegetarian' },
      ] }),
      field('dishIds', 'Referenced existing dishes (optional)', 'multi', { wide: true, options }),
      field('dishNames', 'Included dishes (comma-separated)', 'list', { wide: true, placeholder: 'Steamed rice, Sambar, Rasam' }),
      field('pricePaise', 'Price per guest (₹)', 'money', { placeholder: 'Set a price to enable priced selection' }),
      field('minimumGuests', 'Minimum guests', 'number', { min: 1, max: 100000, defaultValue: 1 }),
      field('displayOrder', 'Display order', 'number'),
      field('isAvailable', 'Available', 'checkbox', { defaultValue: true }),
      field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
    ]
  return kind === 'packages' ? (
    <AdminCrud title="Package Pricing" description="Set starting prices, included meal allowances and guest requirements."
      endpoint="/admin/official-packages" fields={fields} singular="package" fixedRecords
      cardSecondary={(record) => record.isPublished ? packagePriceParts(record).join(' + ') || 'Price on request' : 'Unavailable for customization'} />
  ) : (
    <AdminCrud title="Meal Bundles" description="Group existing dishes into published meal selections."
      endpoint="/admin/meal-bundles" fields={fields} singular="meal bundle" cardImageField="image"
      cardSecondary={(item) => item.pricePaise != null ? `${formatPaise(item.pricePaise)} per guest` : 'Price on request'} />
  )
}

function QuotationCharges() {
  const [values, setValues] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest('/admin/quotation-charges')
      .then((data) => {
        if (active) setValues({ tax: data.taxBasisPoints / 100, fee: data.feePaise / 100, label: data.feeLabel,
          groupPrices: Object.fromEntries(Object.entries(data.groupPrices || {}).map(([id, price]) => [id, price / 100])),
        })
      })
      .catch((failure) => { if (active) setError(pageError(failure)) })
    return () => { active = false }
  }, [])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await apiRequest('/admin/quotation-charges', {
        method: 'PATCH', body: { taxBasisPoints: Math.round(values.tax * 100), feePaise: Math.round(values.fee * 100), feeLabel: values.label,
          groupPrices: Object.fromEntries(Object.entries(values.groupPrices).filter(([, amount]) => amount !== '')
            .map(([id, amount]) => [id, Math.round(amount * 100)])),
        },
      })
      setSuccess('Quotation charges saved.')
    } catch (failure) { setError(pageError(failure)) }
    finally { setSaving(false) }
  }

  return (
    <section className="admin-panel">
      <PageIntro eyebrow="EVENT QUOTATIONS" title="Quotation Charges" description="Set taxes and additional event charges for estimates." />
      <Notice error={error} success={success} />
      {values && <form className="admin-form" onSubmit={save}>
        <label className="admin-field"><span>Tax (%)</span><input type="number" min="0" max="100" step="0.01" required value={values.tax}
          onChange={(event) => setValues({ ...values, tax: event.target.value })} /></label>
        <label className="admin-field"><span>Additional fixed event charge (₹)</span><input type="number" min="0" max="10000000" step="0.01" required value={values.fee}
          onChange={(event) => setValues({ ...values, fee: event.target.value })} /></label>
        <label className="admin-field"><span>Charge label</span><input maxLength={100} value={values.label}
          onChange={(event) => setValues({ ...values, label: event.target.value })} /></label>
        {optionGroups.map(({ id, name }) => (
          <label className="admin-field" key={id}>
            <span>{name} base rate (₹ {priceUnits[demoGroupRates[id].unit]})</span>
            <input type="number" min="0" max="10000000" step="0.01" value={values.groupPrices[id] ?? ''}
              placeholder={`Demo rate ${formatPaise(demoGroupRates[id].pricePaise)}`}
              onChange={(event) => setValues({ ...values, groupPrices: { ...values.groupPrices, [id]: event.target.value } })} />
          </label>
        ))}
        <button type="submit" className="admin-primary-button" disabled={saving}>Save charges</button>
      </form>}
    </section>
  )
}

const movedPricingTabs = new Set(['meals', 'charges'])

export function AdminServices() {
  const [query, setQuery] = useSearchParams()
  const requestedTab = query.get('tab')
  if (movedPricingTabs.has(requestedTab)) return <Navigate to={`/admin/customization?tab=${requestedTab}`} replace />
  if (requestedTab === 'dish-pricing') return <Navigate to="/admin/services?tab=pricing" replace />

  const tab = requestedTab === 'pricing' ? 'pricing' : 'services'
  const startWithNew = query.get('new') === '1'
  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Services and pricing">
        <button type="button" role="tab" aria-selected={tab === 'services'} onClick={() => setQuery({})}>Services</button>
        <button type="button" role="tab" aria-selected={tab === 'pricing'} onClick={() => setQuery({ tab: 'pricing' })}>Package Pricing</button>
      </div>
      {tab === 'pricing' ? <CataloguePricingPanel kind="packages" /> : (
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
  field('coverImage', 'Category cover image', 'media', { required: true, wide: true, uploadEndpoint: '/admin/media/event-photo' }),
  field('displayOrder', 'Display order', 'number', { defaultValue: 0 }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

export function AdminEvents() {
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState(query.get('tab') === 'categories' || query.get('new') === '1' ? 'categories' : 'events')
  const startWithNew = query.get('new') === '1'
  const [categories, setCategories] = useState([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [editingEvent, setEditingEvent] = useState(false)

  useEffect(() => {
    if (tab !== 'events') return undefined
    let active = true
    setCategoryError('')
    loadPortfolioRecords('events')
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
      {!editingEvent && <div className="admin-tabs" role="tablist" aria-label="Events management">
        <button type="button" role="tab" aria-selected={tab === 'categories'} onClick={() => setTab('categories')}>Event Categories</button>
        <button type="button" role="tab" aria-selected={tab === 'events'} onClick={() => { setSelectedCategoryId(''); setTab('events') }}>Individual Events</button>
      </div>}
      {tab === 'categories' ? (
        <AdminCrud
          title="Event Categories"
          description="Manage covers, visibility and display order. To delete a category with events, first move each event using its Category field."
          endpoint="/admin/events"
          fields={eventFields}
          singular="event category"
          plural="event categories"
          startWithNew={startWithNew}
          modalForNew
          cardImageField="coverImage"
          cardFallbackImages={eventCategoryImages}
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
          <AdminOurWorks categories={categories} initialCategory={selectedCategoryId} onEditingChange={setEditingEvent} />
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
  const mediaRequest = useRef(0)
  const activeTab = useRef(tab)
  activeTab.current = tab

  const listUrlForTab = (activeTab) => {
    if (activeTab === 'events-gallery') return '/admin/media/events-gallery'
    if (activeTab === 'home-gallery') return '/admin/media?placement=home-gallery&limit=100'
    return '/admin/media?limit=100'
  }

  const loadImages = useCallback(async (showLoading = true) => {
    if (tab !== activeTab.current) return
    const request = ++mediaRequest.current
    if (showLoading) setImagesLoading(true)
    try {
      const endpoint = listUrlForTab(tab)
      const list = tab === 'events-gallery' ? getList(await apiRequest(endpoint)) : await loadPricingRecords(endpoint)
      if (request !== mediaRequest.current || tab !== activeTab.current) return
      setImages(list)
      setError('')
    } catch (requestError) {
      if (request === mediaRequest.current && tab === activeTab.current) setError(pageError(requestError))
    } finally {
      if (request === mediaRequest.current && tab === activeTab.current) setImagesLoading(false)
    }
  }, [tab])

  useEffect(() => {
    setFile(null)
    setEditingImage(null)
    setDeleteTarget(null)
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
        body: { galleryPlacements: nextPlacements },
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


const customizationServiceFields = (groups) => [
  field('name', 'Option name', 'text', { required: true }),
  field('category', 'Service or counter', 'select', { required: true, options:
    groups.map(({ id, name }) => ({ value: id, label: name })) }),
  field('isUpgrade', 'Upgrade to an included service', 'checkbox', { defaultValue: false }),
  field('eventPricePaise', 'Quotation price (₹)', 'money'),
  field('upgradePaise', 'Upgrade difference only (₹)', 'money'),
  field('eventPriceUnit', 'Quotation pricing unit', 'select', { defaultValue: 'per-event', options:
    Object.entries(priceUnits).map(([value, label]) => ({ value, label })) }),
  field('description', 'Short description', 'textarea', { wide: true, maxLength: 500 }),
  field('image', 'Image', 'media', { wide: true }),
  field('displayOrder', 'Display order', 'number', { min: 0, defaultValue: 0 }),
  field('isAvailable', 'Available', 'checkbox', { defaultValue: true }),
  field('isPublished', 'Published', 'checkbox', { defaultValue: true }),
]

const customizationTabs = [
  ['meals', 'Meal Bundles'],
  ['catering', 'Event Services'],
  ['additional', 'Counters'],
  ['charges', 'Rates and Charges'],
  ['enquiries', 'Customization Enquiries'],
]
const eventServiceFields = customizationServiceFields(serviceGroups)
const counterFields = customizationServiceFields(counterGroups)
  .filter(({ name }) => !['isUpgrade', 'upgradePaise'].includes(name))

function formatCustomizationOption(item) {
  const group = optionGroups.find(({ id }) => id === item.category)
  const price = validPaise(item.eventPricePaise)
    ? `${formatPaise(item.eventPricePaise)} ${priceUnits[item.eventPriceUnit] || (item.section === 'food' ? 'per guest' : 'per event')}`
    : 'Price on request'
  return [group?.name || item.category, price].filter(Boolean).join(' · ')
}

export function AdminCustomization() {
  const [query] = useSearchParams()
  const initialTab = query.get('tab')
  const [tab, setTab] = useState(customizationTabs.some(([id]) => id === initialTab) ? initialTab : 'catering')
  if (initialTab === 'packages') return <Navigate to="/admin/services?tab=pricing" replace />
  const counters = tab === 'additional'
  const title = customizationTabs.find(([id]) => id === tab)[1]
  return (
    <div className="admin-page">
      <div className="admin-tabs" role="tablist" aria-label="Customization management">
        {customizationTabs.map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </div>
      {tab === 'enquiries' ? (
        <AdminCustomizationEnquiries />
      ) : tab === 'meals' ? (
        <CataloguePricingPanel kind="meals" />
      ) : tab === 'charges' ? <QuotationCharges /> : (
        <AdminCrud key={tab} title={title}
          description={counters ? 'Manage options for the four counters in Additional Counters.'
            : 'Manage options and quotation rates shown in Event Services.'}
          endpoint="/admin/customization-options"
          listEndpoint={`/admin/customization-options?section=${tab}`}
          fixedPayload={{ section: tab }}
          fields={counters ? counterFields : eventServiceFields}
          optionGroupsFilter={counters ? counterGroups : serviceGroups}
          singular={counters ? 'counter option' : 'service option'}
          modalForNew cardImageField="image" cardSecondary={formatCustomizationOption}
          cardStatus={(item) => !item.isPublished ? 'Unpublished' : item.isAvailable === false ? 'Unavailable' : 'Available'}
        />
      )}
    </div>
  )
}
