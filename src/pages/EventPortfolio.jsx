import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Camera, MapPin, Play, X } from 'lucide-react'
import { portfolioVideoSource } from '../../server/src/lib/portfolioVideo.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './EventPortfolio.css'

export function eventDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(date)
}

export function PortfolioImage({ src, alt = '', eager = false, className }) {
  const [failed, setFailed] = useState('')
  const source = resolveMediaUrl(src)
  return source && failed !== source
    ? <img className={className} src={source} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(source)} />
    : <span className={className} role={alt ? 'img' : undefined} aria-label={alt || undefined} data-image-placeholder=""><Camera size={24} aria-hidden="true" /></span>
}

export function PortfolioBreadcrumb({ category, title }) {
  return (
    <nav className="portfolio-breadcrumb" aria-label="Breadcrumb">
      <Link to="/events">Our Works</Link><span aria-hidden="true">/</span>
      {title && category?.slug ? <Link to={`/events/${category.slug}`}>{category.title}</Link> :
        <span aria-current={title ? undefined : 'page'}>{category?.title || 'Events'}</span>}
      {title && <><span aria-hidden="true">/</span><span aria-current="page">{title}</span></>}
    </nav>
  )
}

function PhotoDialog({ photos, index, title, move, close }) {
  const dialog = useRef(null)
  const start = useRef(null)
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element.showModal()
    return () => {
      if (element.open) element.close()
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  const photo = photos[index]
  return (
    <dialog ref={dialog} className="portfolio-lightbox" aria-label={`${title} photo viewer`}
      onCancel={close} onClick={(event) => { if (event.target === event.currentTarget) close() }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          move(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <button type="button" autoFocus className="portfolio-lightbox-close" aria-label="Close image viewer" onClick={close}><X /></button>
      {photos.length > 1 && <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ArrowLeft /></button>}
      <figure
        onTouchStart={(event) => {
          const touch = event.touches[0]
          start.current = { x: touch.clientX, y: touch.clientY }
        }}
        onTouchEnd={(event) => {
          const origin = start.current
          start.current = null
          if (!origin) return
          const touch = event.changedTouches[0]
          const dx = touch.clientX - origin.x
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(touch.clientY - origin.y)) move(dx > 0 ? -1 : 1)
        }}>
        <PortfolioImage src={photo.url} alt={photo.caption || `${title} photo ${index + 1}`} eager />
        <figcaption aria-live="polite">{photo.caption && `${photo.caption} · `}{index + 1} / {photos.length}</figcaption>
      </figure>
      {photos.length > 1 && <button type="button" aria-label="Next photo" onClick={() => move(1)}><ArrowRight /></button>}
    </dialog>
  )
}

export function PortfolioVideo({ video, fallbackPoster }) {
  const [active, setActive] = useState(false)
  const source = portfolioVideoSource(video.url)
  if (!source) return null
  const title = video.title || 'Event highlight'
  const poster = resolveMediaUrl(video.thumbnail || source.thumbnail || fallbackPoster)
  return (
    <figure className="portfolio-video">
      {active ? (
        source.embed
          ? <iframe src={`${source.embed}?autoplay=1`} title={title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          : <video controls autoPlay playsInline preload="none" src={resolveMediaUrl(source.src)} poster={poster || undefined} aria-label={title} />
      ) : (
        <button type="button" aria-label={`Play ${title}`} onClick={() => setActive(true)}>
          {poster && <PortfolioImage src={poster} />}
          <span><Play fill="currentColor" size={23} aria-hidden="true" /></span>
        </button>
      )}
      <figcaption>{title}</figcaption>
    </figure>
  )
}

export function EventPresentation({ event, preview = false, backLink }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const photos = (event.galleryImages || []).map((url, index) => ({ url, caption: event.galleryCaptions?.[index] })).filter(({ url }) => url)
  const videos = (event.videos || []).filter((video) => portfolioVideoSource(video.url))
  const date = eventDate(event.eventDate)
  const Heading = preview ? 'h3' : 'h1'
  return (
    <div className="portfolio-presentation">
      <section className="portfolio-feature">
        <div>
          {backLink}
          {preview && event.category?.title && <p>{event.category.title}</p>}
          <Heading>{event.title}</Heading>
          {(event.location || event.venue || date) && (
            <ul className="portfolio-meta">
              {(event.location || event.venue) && <li><MapPin size={17} aria-hidden="true" />{[event.venue, event.location].filter(Boolean).join(', ')}</li>}
              {date && <li><CalendarDays size={17} aria-hidden="true" />{date}</li>}
            </ul>
          )}
          {event.shortDescription && <p>{event.shortDescription}</p>}
          {event.description && event.description !== event.shortDescription && <p>{event.description}</p>}
        </div>
        {(event.coverImage || photos[0]) && <PortfolioImage className="portfolio-feature-cover" src={event.coverImage || photos[0]?.url} alt={event.title} eager />}
      </section>
      {photos.length > 0 && (
        <section className="portfolio-media" aria-label="Event Gallery">
          <h2>Event Gallery</h2>
          <div className="portfolio-photo-grid">
            {photos.map(({ url, caption }, index) => (
              <figure key={`${url}-${index}`}>
                <button type="button" aria-label={caption ? `View photo: ${caption}` : `View photo ${index + 1}`} onClick={() => setSelectedPhoto(index)}>
                  <PortfolioImage src={url} alt={caption || `${event.title} photo ${index + 1}`} />
                </button>
                {caption && <figcaption>{caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}
      {videos.length > 0 && (
        <section className="portfolio-media" aria-label="Event Highlights">
          <h2>Event Highlights</h2>
          <div className="portfolio-video-grid">
            {videos.map((video, index) => (
              <PortfolioVideo key={`${video.url}-${index}`} video={video}
                fallbackPoster={event.coverImage || photos[0]?.url} />
            ))}
          </div>
        </section>
      )}
      {selectedPhoto !== null && photos[selectedPhoto] && <PhotoDialog photos={photos} index={selectedPhoto} title={event.title}
        move={(direction) => setSelectedPhoto((index) => (index + direction + photos.length) % photos.length)} close={() => setSelectedPhoto(null)} />}
    </div>
  )
}
