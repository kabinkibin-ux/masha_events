import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { eventCategoryImages, serviceImages } from '../services/defaultImageAssets.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './EventCategoryShowcase.css'

const workLabels = {
  weddings: 'Wedding',
  'birthday-parties': 'Birthday',
  'corporate-events': 'Corporate',
  'private-events': 'Private',
}

function photoUrl(value) {
  const url = resolveMediaUrl(value)
  return /screenshot|screen[ -]?capture|gaming|mockup|wireframe|website[ -]?design/i.test(url) ? '' : url
}

function ShowcasePhoto({ className, sources, alt }) {
  const [failed, setFailed] = useState([])
  const source = sources.find((url) => url && !failed.includes(url))
  if (!source) {
    return <span className={className} data-missing-photo="" role={alt ? 'img' : undefined} aria-label={alt ? `${alt} unavailable` : undefined} />
  }
  return (
    <img
      className={className}
      src={source}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed((current) => [...current, source])}
    />
  )
}

export default function EventCategoryShowcase({ category, reversed }) {
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('loading')
  const section = useRef(null)
  const [visible, setVisible] = useState(false)
  const headingId = useId()
  const title = category.title || category.name
  const categoryPath = `/events/${category.slug}`

  useEffect(() => {
    const controller = new AbortController()
    let loading = false

    const refresh = async () => {
      if (loading || document.hidden) return
      loading = true
      try {
        const result = await apiRequest(`/public/event-categories/${encodeURIComponent(category.slug)}/items`, {
          signal: controller.signal,
        })
        if (!controller.signal.aborted) {
          setEvents(result.slice(0, 5))
          setStatus('ready')
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error.status === 404) setEvents([])
          setStatus('error')
        }
      } finally {
        loading = false
      }
    }

    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [category.slug])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setVisible(true)
      observer.disconnect()
    }, { threshold: 0.12 })
    observer.observe(section.current)
    return () => observer.disconnect()
  }, [])

  const categoryAsset = eventCategoryImages[category.slug] || serviceImages[category.slug] ||
    serviceImages[category.slug.replace(/s$/, '')]
  const categoryPhotos = [category.coverImage, category.image, ...(category.galleryImages || [])].map(photoUrl).filter(Boolean)
  const eventPhotos = events.flatMap((event) => [event.coverImage, ...(event.galleryImages || [])]).map(photoUrl).filter(Boolean)
  const mainPhotos = [...categoryPhotos, categoryAsset, ...eventPhotos]

  return (
    <section
      ref={section}
      className="event-category-showcase"
      aria-labelledby={headingId}
      data-category={category.slug}
      data-reversed={reversed || undefined}
      data-visible={visible || undefined}
    >
      <div className="event-category-showcase-main">
        <ShowcasePhoto sources={mainPhotos} alt={category.altText || category.alt || `${title} photograph`} />
      </div>
      <div className="event-category-showcase-content">
        <h2 id={headingId}><span>{title}</span></h2>
        {events.length ? (
          <ol className="event-category-showcase-events">
            {events.map((event, index) => (
              <li key={event.id || event.slug} style={{ '--event-category-row-delay': `${index * 45}ms` }}>
                <Link to={`${categoryPath}/${event.slug}`}>
                  <span className="event-category-showcase-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}.</span>
                  <span>{event.title}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <span className="event-category-showcase-status" role="status">
            {status === 'loading' ? 'Loading events…' : status === 'error' ? 'Events could not be loaded.' : 'No events are currently published.'}
          </span>
        )}
        <Link className="event-category-showcase-button" to={categoryPath}>
          View {workLabels[category.slug] || title} Works <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
