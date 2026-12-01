import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import contactChef from '../assets/get-in-touch-chef.webp'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './ContactPreviewSection.css'

const contactContentDefaults = {
  'home.contact.heading': "Let's Plan Your\nNext Event.",
  'home.contact.description': 'Have an event in mind? We’d love to hear from you. Whether it’s a wedding, birthday, corporate gathering or a special celebration, our team is here to make it memorable.',
  'home.contact.followup': 'Share your details, and we’ll get back to you shortly with the best arrangements.',
}

export default function ContactPreviewSection() {
  const content = usePublicContent(contactContentDefaults)
  const sectionRef = useRef(null)
  const [hasEntered, setHasEntered] = useState(false)
  const headingLines = content['home.contact.heading'].split(/\r?\n/)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setHasEntered(true)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHasEntered(true)
        observer.disconnect()
      }
    }, { threshold: 0.15 })

    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      className={`contact-preview-section${hasEntered ? ' is-visible' : ''}`}
      aria-labelledby="contact-preview-heading"
    >
      <div className="contact-preview-container">
        <figure className="contact-preview-portrait">
          <img
            src={resolveMediaUrl(content['home.contact.heading.image'] || contactChef)}
            alt={content['home.contact.heading.imageAlt'] || 'Illustrated chef holding a covered serving platter'}
            loading="lazy"
            decoding="async"
          />
        </figure>

        <div className="contact-preview-content">
          <p className="contact-preview-label">
            <span>GET IN TOUCH</span>
            <span aria-hidden="true" />
          </p>
          <h2 className="contact-preview-heading" id="contact-preview-heading">
            <span>{headingLines[0] || "Let's Plan Your"}</span>
            <em>{headingLines.slice(1).join(' ') || 'Next Event.'}</em>
          </h2>
          <p className="contact-preview-copy">{content['home.contact.description']}</p>
          <p className="contact-preview-copy contact-preview-copy--second">{content['home.contact.followup']}</p>
          <Link className="contact-preview-link" to="/book-event">
            <span>BOOK AN EVENT</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
