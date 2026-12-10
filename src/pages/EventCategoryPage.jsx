import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiRequest } from '../services/api.js'
import { eventCategoryImages } from '../services/defaultImageAssets.js'
import { applyPageMetadata } from '../seo.js'
import { eventDate, PortfolioBreadcrumb, PortfolioImage } from './EventPortfolio.jsx'

function CategoryListing({ slug }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [location, setLocation] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/public/event-categories'),
      apiRequest(`/public/event-categories/${encodeURIComponent(slug)}/items`),
    ]).then(([categories, events]) => {
      if (!active) return
      const category = categories.find((item) => item.slug?.toLowerCase() === slug.toLowerCase()) ||
        categories.find((item) => item.slug === events[0]?.category?.slug) ||
        categories.find((item) => (item.title || item.name)?.toLowerCase() === slug.toLowerCase().replace(/[-_]+/g, ' '))
      if (!category) setError('This event category is unavailable.')
      else setData({ category, events })
    }).catch((failure) => {
      if (active) setError(failure.status === 404 ? 'This event category is unavailable.' : 'Events could not be loaded. Please try again.')
    })
    return () => { active = false }
  }, [slug])

  const category = data?.category
  const title = category?.title || category?.name
  useEffect(() => {
    if (title) applyPageMetadata(window.location.pathname, { title: `${title} | Masha Catering & Events`, description: category.shortDescription || category.description, noindex: false })
    else if (error) applyPageMetadata(window.location.pathname, { noindex: true })
  }, [title, category, error])

  const locations = new Map()
  for (const event of data?.events || []) {
    if (event.location) locations.set(event.location.toLowerCase(), event.location)
  }
  const events = data?.events.filter((event) => !location || event.location?.toLowerCase() === location) || []

  return (
    <div className="portfolio-page">
      <PortfolioBreadcrumb category={title && { title }} />
      <Link className="portfolio-back" to="/events">Back to Our Works</Link>
      {error ? <p role="alert">{error}</p> : !category ? <p role="status">Loading events…</p> : (
        <>
          <h1>{title}</h1>
          {(category.shortDescription || category.description) && <p>{category.shortDescription || category.description}</p>}
          {data.events.length >= 3 && locations.size > 1 && (
            <label className="portfolio-filter">Location
              <select value={location} onChange={(event) => setLocation(event.target.value)}>
                <option value="">All locations</option>
                {[...locations].sort(([, a], [, b]) => a.localeCompare(b)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          )}
          {events.length ? (
            <div className="portfolio-grid">
              {events.map((event) => (
                <Link className="portfolio-card" to={`/events/${category.slug}/${event.slug}`} key={event.id}>
                  <span className="portfolio-card-cover"><PortfolioImage src={event.coverImage || event.galleryImages?.[0] || category.coverImage || category.image || eventCategoryImages[category.slug]} /></span>
                  <h2>{event.title}</h2>
                  {(event.location || event.venue) && <p>{[event.venue, event.location].filter(Boolean).join(', ')}</p>}
                  {eventDate(event.eventDate) && <p>{eventDate(event.eventDate)}</p>}
                  <span data-action>View Event <span aria-hidden="true">→</span></span>
                </Link>
              ))}
            </div>
          ) : <p>No events are currently published in this category.</p>}
        </>
      )}
    </div>
  )
}

export default function EventCategoryPage() {
  const { categorySlug } = useParams()
  return <CategoryListing key={categorySlug} slug={categorySlug} />
}
