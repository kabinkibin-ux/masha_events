import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import { usePublicContent, usePublicList } from '../services/publicData.js'
import { serviceImages } from '../services/defaultImageAssets.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import weddingDining from '../assets/gallery/wedding-entrance.jpg'
import './ServicesPage.css'

const servicesContentDefaults = {
  'services.intro': 'Crafting Memorable\nCelebrations',
}

const services = [
  {
    title: 'Wedding Events',
    description:
      'Make your special day truly unforgettable with exquisite catering, elegant arrangements and exceptional hospitality.',
    action: 'PLAN YOUR WEDDING',
    to: '/book-event',
    modalDescription: 'Beautiful beginnings, thoughtfully planned.',
    details: [
      'Customized wedding menus',
      'Wedding decorations',
      'Dining arrangements',
      'Guest hospitality',
    ],
    image: serviceImages['wedding-events'],
    alt: 'A grand wedding reception hall prepared for guests',
  },
  {
    title: 'Corporate Events',
    description:
      'Professional catering and event solutions for business meetings, conferences and corporate celebrations, delivered with precision and elegance.',
    action: 'PLAN YOUR CORPORATE EVENT',
    to: '/book-event',
    modalDescription: 'Professional experiences, perfectly delivered.',
    details: [
      'Corporate catering menus',
      'Conference arrangements',
      'Buffet and refreshments',
      'Professional guest service',
    ],
    image: serviceImages['corporate-events'],
    alt: 'A formal banquet dining arrangement for a corporate gathering',
    reverse: true,
  },
  {
    title: 'Engagement',
    description:
      'Celebrate the beginning of your beautiful journey with elegant arrangements, delicious cuisine and memorable experiences.',
    action: 'PLAN YOUR ENGAGEMENT',
    to: '/book-event',
    modalDescription: 'Celebrate the beginning of forever.',
    details: [
      'Customized engagement menus',
      'Ring ceremony arrangements',
      'Floral decorations',
      'Guest hospitality',
    ],
    image: serviceImages.engagement,
    alt: 'A floral dining arrangement prepared for an engagement celebration',
  },
  {
    title: 'Birthday Party',
    description:
      'Make every birthday special with delightful food, creative decorations and joyful celebrations for all ages.',
    action: 'PLAN YOUR BIRTHDAY',
    to: '/book-event',
    modalDescription: 'Make every birthday a beautiful memory.',
    details: [
      'Customized party menus',
      'Theme decorations',
      'Cake table arrangements',
      'Guest dining service',
    ],
    image: serviceImages['birthday-party'],
    alt: 'Colorful birthday dessert table with balloons, cake, and party decorations',
    reverse: true,
  },
  {
    title: 'Baby Shower',
    description:
      'Welcome a precious new beginning with beautiful decorations, thoughtfully prepared menus and heartwarming celebrations.',
    action: 'PLAN YOUR BABY SHOWER',
    to: '/book-event',
    modalDescription: 'A joyful celebration of new beginnings.',
    details: [
      'Traditional or customized menus',
      'Baby shower decorations',
      'Sweet and dessert arrangements',
      'Family dining service',
    ],
    image: serviceImages['baby-shower'],
    alt: 'Pastel baby shower dessert table decorated with flowers and teddy bears',
  },
  {
    title: 'Housewarming',
    description:
      'Celebrate your new home with authentic flavours, traditional hospitality and memorable moments with family and friends.',
    action: 'PLAN YOUR HOUSEWARMING',
    to: '/book-event',
    modalDescription: 'Celebrate your new home with warmth.',
    details: [
      'Traditional catering menus',
      'Floral arrangements',
      'Dining setup',
      'Family and guest hospitality',
    ],
    image: serviceImages.housewarming,
    alt: 'Women decorating a home entrance with marigold garlands for a traditional Indian celebration',
    reverse: true,
  },
]

const pricingPlans = [
  {
    name: 'ESSENTIAL',
    description: 'Simple celebrations with delightful food.',
    inclusions: [
      'Standard menu',
      'Welcome drink',
      'Main course',
      'Basic dessert',
      'Buffet service',
    ],
    price: '₹299',
  },
  {
    name: 'CLASSIC',
    description: 'Traditional flavours and elegant dining.',
    inclusions: [
      'Customized menu',
      'Welcome drinks',
      'Starters & main course',
      'Dessert selection',
      'Professional service',
    ],
    price: '₹499',
  },
  {
    name: 'PREMIUM',
    description: 'An exceptional culinary experience.',
    inclusions: [
      'Premium menu',
      'Multiple starters',
      'Live food counter',
      'Premium desserts',
      'Elegant dining setup',
    ],
    price: '₹799',
  },
  {
    name: 'LUXURY',
    description: 'A complete premium celebration.',
    inclusions: [
      'Exclusive customized menu',
      'Premium beverages',
      'Multiple live food counters',
      'Luxury dining setup',
      'Dedicated service team',
    ],
    price: '₹1,199',
  },
]

function ServiceRow({ service, onSelect }) {
  const rowRef = useRef(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const row = rowRef.current
    if (!row) return undefined

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setIsVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.15 })

    observer.observe(row)
    return () => observer.disconnect()
  }, [])

  return (
    <article
      ref={rowRef}
      className={`services-row${service.reverse ? ' services-row--reverse' : ''}${isVisible ? ' is-visible' : ''}`}
    >
      {service.image ? (
        <button
          className="services-row-photo services-row-photo-button"
          type="button"
          aria-label={`View ${service.title} details`}
          aria-haspopup="dialog"
          onClick={(event) => onSelect(service, event.currentTarget)}
        >
          <img src={resolveMediaUrl(service.image)} alt={service.alt} loading="lazy" decoding="async" />
        </button>
      ) : (
        <figure className="services-row-photo" aria-hidden="true" />
      )}
      <div className="services-row-content">
        <h2 className="services-row-heading">
          <button
            className="services-row-heading-button"
            type="button"
            aria-haspopup="dialog"
            onClick={(event) => onSelect(service, event.currentTarget)}
          >
            {service.title}
          </button>
        </h2>
        <p className="services-row-description">{service.description}</p>
        <button
          className="services-action-link"
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => onSelect(service, event.currentTarget)}
        >
          <span>{service.action}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  )
}

function EventDetailsModal({
  event,
  closing,
  closeButtonRef,
  dialogRef,
  onClose,
  onNavigate,
}) {
  const titleWords = event.title.split(' ')

  return createPortal(
    <div
      className={`event-details-backdrop${closing ? ' event-details-backdrop--closing' : ''}`}
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) onClose()
      }}
    >
      <section
        ref={dialogRef}
        className="event-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-details-title"
        aria-describedby="event-details-description"
        tabIndex={-1}
      >
        <div className="event-details-layout">
          {event.image && (
            <img className="event-details-photo" src={resolveMediaUrl(event.image)} alt={event.alt} />
          )}
          <div className="event-details-content">
            <div className="event-details-topline">
              <p className="event-details-label">MASHA EVENTS</p>
              <button
                ref={closeButtonRef}
                className="event-details-close"
                type="button"
                aria-label="Close event details"
                onClick={onClose}
              >
                ×
              </button>
            </div>
            <span className="event-details-divider" aria-hidden="true" />
            <h2 className="event-details-title" id="event-details-title">
              {titleWords.length > 1 ? (
                <>
                  {titleWords.slice(0, -1).join(' ')} <em>{titleWords[titleWords.length - 1]}</em>
                </>
              ) : (
                event.title
              )}
            </h2>
            <p className="event-details-description" id="event-details-description">
              {event.modalDescription}
            </p>
            <ul className="event-details-list">
              {event.details.map((detail) => (
                <li key={detail}>
                  <span className="event-details-check" aria-hidden="true">✓</span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
            <Link
              className="event-details-book"
              to={event.to}
              onClick={onNavigate}
            >
              BOOK YOUR EVENT <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  )
}

function PricingPlansSection({ plans }) {
  return (
    <section className="pricing-plans" aria-labelledby="pricing-plans-title">
      <div className="pricing-plans-inner">
        <p className="pricing-plans-eyebrow">MASHA CATERING &amp; EVENTS</p>
        <h2 className="pricing-plans-title" id="pricing-plans-title">Pricing Plans</h2>
        <div className="pricing-plans-grid">
          {plans.map((plan) => (
            <article className="pricing-plan" key={plan.name}>
              <p className="pricing-plan-description">{plan.description}</p>
              <ul className="pricing-plan-inclusions">
                {plan.inclusions.map((inclusion) => (
                  <li key={inclusion}>
                    <span aria-hidden="true">✓</span>
                    <span>{inclusion}</span>
                  </li>
                ))}
              </ul>
              <h3 className="pricing-plan-name">{plan.name}</h3>
              <p className="pricing-plan-price">{plan.price}</p>
              <p className="pricing-plan-per-person">Per person</p>
              <Link className="pricing-plan-enquire" to="/book-event">
                ENQUIRE <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function ServicesPage() {
  const serviceData = usePublicList('/public/services', services)
  const pricingData = usePublicList('/public/pricing', pricingPlans)
  const content = usePublicContent(servicesContentDefaults)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [isClosing, setIsClosing] = useState(false)
  const openerRef = useRef(null)
  const closeTimerRef = useRef(null)
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)
  const restoreFocusRef = useRef(true)
  const navigatingRef = useRef(false)
  const serviceRows = serviceData.available
    ? serviceData.items.map((item, index) => {
      const fallback = services.find((service) => service.title === (item.title || item.name || item.slug))
      return {
        ...fallback,
        ...item,
        title: item.title || item.name || fallback?.title || 'Catering service',
        description: item.description || fallback?.description || '',
        to: '/book-event',
        modalDescription: item.modalDescription || fallback?.modalDescription || item.description || '',
        details: Array.isArray(item.details) ? item.details : fallback?.details || [],
        image: item.image || item.imageUrl || fallback?.image,
        alt: item.alt || item.altText || fallback?.alt || '',
        reverse: typeof item.reverse === 'boolean' ? item.reverse : index % 2 === 1,
      }
    })
    : services
  const pricingRows = pricingData.available
    ? pricingData.items.map((item) => ({
      ...item,
      name: item.name || item.title || 'Package',
      description: item.description || '',
      inclusions: Array.isArray(item.inclusions) ? item.inclusions : [],
      price: typeof item.price === 'number'
        ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: item.currency || 'INR',
          maximumFractionDigits: 0,
        }).format(item.price)
        : item.price || '',
    }))
    : pricingPlans
  const servicesIntroLines = content['services.intro'].split(/\r?\n/)

  const openEvent = (event, opener) => {
    if (selectedEvent) return
    openerRef.current = opener
    restoreFocusRef.current = true
    navigatingRef.current = false
    setIsClosing(false)
    setSelectedEvent(event)
  }

  const closeEvent = () => {
    if (!selectedEvent || closeTimerRef.current !== null) return

    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      setSelectedEvent(null)
      setIsClosing(false)
    }, 200)
  }

  useEffect(() => {
    if (!selectedEvent) return undefined

    const body = document.body
    const scrollY = window.scrollY
    const originalStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    }

    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (keyEvent) => {
      if (keyEvent.key === 'Escape') {
        keyEvent.preventDefault()
        closeEvent()
        return
      }

      if (keyEvent.key !== 'Tab' || !dialogRef.current) return

      const focusableElements = dialogRef.current.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      )
      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (!firstElement) {
        keyEvent.preventDefault()
      } else if (!dialogRef.current.contains(document.activeElement)) {
        keyEvent.preventDefault()
        firstElement.focus()
      } else if (keyEvent.shiftKey && document.activeElement === firstElement) {
        keyEvent.preventDefault()
        lastElement.focus()
      } else if (!keyEvent.shiftKey && document.activeElement === lastElement) {
        keyEvent.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      body.style.position = originalStyles.position
      body.style.top = originalStyles.top
      body.style.left = originalStyles.left
      body.style.right = originalStyles.right
      body.style.width = originalStyles.width
      body.style.overflow = originalStyles.overflow

      if (!navigatingRef.current) {
        const root = document.documentElement
        const originalScrollBehavior = root.style.scrollBehavior
        root.style.scrollBehavior = 'auto'
        window.scrollTo(0, scrollY)
        root.style.scrollBehavior = originalScrollBehavior
      }
      if (restoreFocusRef.current) openerRef.current?.focus({ preventScroll: true })
    }
  }, [selectedEvent])

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
  }, [])

  return (
    <div className="services-page">
      <section className="services-hero" aria-labelledby="services-hero-title">
        <img
          className="services-hero-photo"
          src={weddingDining}
          alt=""
          fetchpriority="high"
        />
        <div className="services-hero-content">
          <p className="services-hero-eyebrow">OUR SERVICES</p>
          <h1 id="services-hero-title">Exceptional Catering</h1>
          <p className="services-hero-script">for Every Celebration.</p>
          <span className="services-hero-rule" aria-hidden="true" />
          <p className="services-hero-description">
            Thoughtfully curated food and event experiences
            <br />
            for life&apos;s most special moments.
          </p>
        </div>
        <svg
          className="services-hero-wave"
          viewBox="0 0 700 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 48 C92 48 151 7 249 12 S393 72 493 51 S612 14 700 23" />
          <path d="M0 57 C92 57 151 16 249 21 S393 81 493 60 S612 23 700 32" />
        </svg>
        <svg
          className="services-hero-leaf services-hero-leaf--left"
          viewBox="0 0 300 210"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="services-hero-leaf-stem"
            d="M-8 92C42 103 66 138 110 151s111 17 192 46M30 101C37 78 49 55 67 32M75 132c18-23 36-39 59-50m3 76c18-22 39-35 63-45m-9 52c21-15 46-23 76-25"
          />
          <path className="services-hero-leaf-shape" d="M56 52C38 53 27 44 24 28c17 1 28 9 32 24Z" />
          <path className="services-hero-leaf-shape" d="M69 36c1-17 10-28 26-34 0 17-9 28-26 34Z" />
          <path className="services-hero-leaf-shape" d="M102 113c-17-1-27-10-30-26 17 1 28 9 30 26Z" />
          <path className="services-hero-leaf-shape" d="M126 91c0-17 9-28 25-35 1 17-8 28-25 35Z" />
          <path className="services-hero-leaf-shape" d="M164 143c-17-2-26-12-28-28 17 2 27 11 28 28Z" />
          <path className="services-hero-leaf-shape" d="M193 121c1-17 11-27 28-32-1 17-11 27-28 32Z" />
          <path className="services-hero-leaf-shape" d="M232 160c-16-3-25-13-26-29 16 3 25 12 26 29Z" />
          <path className="services-hero-leaf-shape" d="M259 139c3-16 13-25 30-28-3 16-13 25-30 28Z" />
        </svg>
      </section>

      <section className="services-intro" aria-labelledby="services-intro-title">
        <h2 id="services-intro-title">
          {servicesIntroLines.map((line, index) => (
            <span key={`${line}-${index}`}>{index > 0 && <br />}{line}</span>
          ))}
        </h2>
      </section>

      <section className="services-rows" aria-label="Masha catering services">
        {serviceRows.map((service) => (
          <ServiceRow key={service.title} service={service} onSelect={openEvent} />
        ))}
      </section>
      <PricingPlansSection plans={pricingRows} />
      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          closing={isClosing}
          closeButtonRef={closeButtonRef}
          dialogRef={dialogRef}
          onClose={closeEvent}
          onNavigate={() => {
            restoreFocusRef.current = false
            navigatingRef.current = true
          }}
        />
      )}
    </div>
  )
}
