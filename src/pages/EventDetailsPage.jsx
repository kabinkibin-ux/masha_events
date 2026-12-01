import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import buffetImage from '../assets/gallery/buffet.jpg'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import { applyPageMetadata } from '../seo.js'
import './EventDetailsPage.css'

function formattedDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function EventDetailsPage() {
  const { categorySlug, eventSlug } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setEvent(null)
    apiRequest(`/public/event-categories/${encodeURIComponent(categorySlug)}/items/${encodeURIComponent(eventSlug)}`)
      .then((data) => {
        if (active) setEvent(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'This event could not be found.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [categorySlug, eventSlug])

  useEffect(() => {
    if (!event) return undefined
    applyPageMetadata(window.location.pathname, {
      title: `${event.title} | Masha Catering & Events`,
      description: event.shortDescription || undefined,
    })
    return undefined
  }, [event])

  if (loading) {
    return <main className="event-detail-state" role="status">Loading event…</main>
  }

  if (!event) {
    return (
      <main className="event-detail-state">
        <p>{error || 'This event could not be found.'}</p>
        <Link to={`/events/${categorySlug}`}><ArrowLeft size={16} /> Back to category</Link>
      </main>
    )
  }

  const eventDate = formattedDate(event.eventDate)
  const bookingUrl = `/book-event?eventType=${encodeURIComponent(event.category?.title || '')}&eventTitle=${encodeURIComponent(event.title)}`
  const gallery = [...new Set((event.galleryImages || []).filter(Boolean))]

  return (
    <main className="event-detail-page">
      <section className="event-detail-hero" aria-labelledby="event-detail-title">
        <div className="event-detail-copy">
          <Link className="event-detail-back" to={`/events/${categorySlug}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to {event.category?.title || 'events'}</span>
          </Link>
          <p className="event-detail-eyebrow">{event.category?.title || 'MASHA CATERING & EVENTS'}</p>
          <h1 id="event-detail-title">{event.title}</h1>
          <span className="event-detail-rule" aria-hidden="true" />
          {event.shortDescription && <p className="event-detail-summary">{event.shortDescription}</p>}
          <div className="event-detail-meta">
            {event.location && <span><MapPin size={16} aria-hidden="true" />{event.location}</span>}
            {eventDate && <span><CalendarDays size={16} aria-hidden="true" />{eventDate}</span>}
          </div>
          <Link className="event-detail-book" to={bookingUrl}>
            <span>Plan This Event</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <figure className="event-detail-cover">
          <img
            src={resolveMediaUrl(event.coverImage || buffetImage)}
            alt={event.title}
            onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = buffetImage }}
          />
        </figure>
      </section>

      {event.description && (
        <section className="event-detail-description" aria-label="About this event">
          <div><p>{event.description}</p></div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="event-detail-gallery" aria-labelledby="event-detail-gallery-title">
          <header>
            <p className="event-detail-eyebrow">MASHA CATERING &amp; EVENTS</p>
            <h2 id="event-detail-gallery-title">Event Gallery</h2>
          </header>
          <div className="event-detail-gallery-grid">
            {gallery.map((image, index) => (
              <img
                key={`${image}-${index}`}
                src={resolveMediaUrl(image)}
                alt={`${event.title} gallery ${index + 1}`}
                loading="lazy"
                onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = buffetImage }}
              />
            ))}
          </div>
        </section>
      )}

      <div className="event-detail-bottom-cta">
        <Link className="event-detail-book" to={bookingUrl}>
          <span>Plan This Event</span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </main>
  )
}
