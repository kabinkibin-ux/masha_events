import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { eventCategoryPath } from '../services/eventCategories.js'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import corporate from '../assets/gallery/pexels-vidalbalielojrfotografia-3376769.jpg'
import socialEvents from '../assets/gallery/Golden Garden Wedding Reception-5.webp'
import premiumCatering from '../assets/gallery/pexels-ann-hannes-45017-36318467.jpg'
import privateCelebrations from '../assets/gallery/Opulent Gold-Toned Banquet Table-3.webp'
import weddingEvents from '../assets/gallery/pexels-sam-clickx-24038849-28950121.jpg'
import birthdayCelebrations from '../assets/gallery/pexels-skylake-19301032.jpg'
import './EventsWeCaterSection.css'

const services = [
  {
    title: 'Wedding Events',
    image: weddingEvents,
    alt: 'A bride standing beneath warm string lights at a wedding reception',
  },
  {
    title: 'Birthday Celebrations',
    image: birthdayCelebrations,
    alt: 'A decorated birthday cake topped with flowers and a lit sparkler',
  },
  {
    title: 'Corporate Events',
    image: corporate,
    alt: 'A formal dining room arranged with tables for a corporate event',
  },
  {
    title: 'Social Events',
    image: socialEvents,
    alt: 'An outdoor garden reception with string lights and floral table arrangements',
  },
  {
    title: 'Premium Catering',
    image: premiumCatering,
    alt: 'A caterer serving a plated meal at a buffet',
  },
  {
    title: 'Private Celebrations',
    image: privateCelebrations,
    alt: 'A gold-toned banquet table set with plated food, flowers, and candles',
  },
]

const eventsContentDefaults = {
  'home.events.heading': 'EVENTS WE CATER',
}

function ServiceSequence({ items, duplicate = false }) {
  return (
    <ul className="events-we-cater-sequence" aria-hidden={duplicate || undefined}>
      {items.map(({ title, image, alt, slug }, index) => (
        <li
          className={`events-we-cater-item${index % 2 === 0 ? ' is-low' : ' is-high'}`}
          key={`${duplicate ? 'duplicate-' : ''}${title}`}
        >
          <Link
            className="events-we-cater-link"
            to={slug ? `/events/${slug}` : eventCategoryPath(title)}
            aria-label={`Learn about ${title}`}
            tabIndex={duplicate ? -1 : undefined}
          >
            <img src={resolveMediaUrl(image)} alt={alt} loading="lazy" decoding="async" draggable="false" />
            <span>{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function EventsWeCaterSection() {
  const content = usePublicContent(eventsContentDefaults)
  const viewportRef = useRef(null)

  useEffect(() => {
    const viewport = viewportRef.current
    const sequence = viewport.querySelector('.events-we-cater-sequence')
    const autoplay = window.matchMedia('(max-width: 1024px) and (prefers-reduced-motion: no-preference)')
    let frame
    let previousTime = 0
    let remainingDistance = 0
    let resumeAfter = 0
    let pointerDown = false
    let inView = false

    const animate = (time) => {
      const elapsed = previousTime ? Math.min(time - previousTime, 40) : 0
      previousTime = time
      if (!pointerDown && time >= resumeAfter && !viewport.querySelector(':focus-visible')) {
        const sequenceWidth = sequence.getBoundingClientRect().width
        remainingDistance += sequenceWidth * elapsed / 42000
        const distance = Math.floor(remainingDistance)
        if (distance && sequenceWidth) {
          viewport.scrollLeft = (viewport.scrollLeft + distance) % sequenceWidth
          remainingDistance -= distance
        }
      }
      frame = requestAnimationFrame(animate)
    }

    const syncAutoplay = () => {
      cancelAnimationFrame(frame)
      previousTime = 0
      if (autoplay.matches && inView) frame = requestAnimationFrame(animate)
    }

    const pause = () => { resumeAfter = performance.now() + 1500 }
    const startSwipe = () => { pointerDown = true }
    const finishSwipe = () => {
      if (!pointerDown) return
      pointerDown = false
      pause()
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      syncAutoplay()
    })
    observer.observe(viewport)
    autoplay.addEventListener('change', syncAutoplay)
    viewport.addEventListener('pointerdown', startSwipe)
    viewport.addEventListener('wheel', pause, { passive: true })
    window.addEventListener('pointerup', finishSwipe)
    window.addEventListener('pointercancel', finishSwipe)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      autoplay.removeEventListener('change', syncAutoplay)
      viewport.removeEventListener('pointerdown', startSwipe)
      viewport.removeEventListener('wheel', pause)
      window.removeEventListener('pointerup', finishSwipe)
      window.removeEventListener('pointercancel', finishSwipe)
    }
  }, [])

  return (
    <section className="events-we-cater-section" aria-labelledby="events-we-cater-heading">
      <h2 className="events-we-cater-heading" id="events-we-cater-heading">
        {content['home.events.heading']}
      </h2>
      <div className="events-we-cater-viewport" ref={viewportRef}>
        <div className="events-we-cater-track">
          <ServiceSequence items={services} />
          <ServiceSequence items={services} duplicate />
        </div>
      </div>
    </section>
  )
}
