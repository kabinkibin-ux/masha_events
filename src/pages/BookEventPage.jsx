import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Mail,
  MessageCircle,
  Phone,
  UsersRound,
  UserRound,
} from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import bookEventHeaderImage from '../assets/book-event-header.png'
import bookEventChefImage from '../assets/book-event-chef.png'
import eventDiningImage from '../assets/gallery/garden-catering-setup.png'
import { apiRequest } from '../services/api.js'
import { EMPTY_PUBLIC_LIST, usePublicContent, usePublicList } from '../services/publicData.js'
import './BookEventPage.css'

const bookingContentDefaults = {
  'booking.intro': 'Share your event details and our team will get in touch to plan your celebration.',
}

function getLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function FormField({ id, label, required = false, icon: Icon, children, className = '' }) {
  return (
    <label className={`book-event-field ${className}`} htmlFor={id}>
      <span className="book-event-field-label">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      <span className="book-event-field-control">
        {children}
        {Icon && <Icon aria-hidden="true" className="book-event-field-icon" size={17} strokeWidth={1.8} />}
      </span>
    </label>
  )
}

export default function BookEventPage() {
  const location = useLocation()
  const content = usePublicContent(bookingContentDefaults)
  const eventData = usePublicList('/public/events', EMPTY_PUBLIC_LIST)
  const eventAliases = {
    Weddings: 'Wedding Events',
    'Birthday Parties': 'Birthday Party',
  }
  const managedEventTypes = eventData.items
    .filter((item) => item.isPublished === true)
    .map((item) => eventAliases[item.title || item.name] || item.title || item.name)
    .filter(Boolean)
  const availableEventTypes = [...new Set(managedEventTypes)]
  const eventTypeOptionsKey = availableEventTypes.join('|')
  const [selectedEventType, setSelectedEventType] = useState('')
  const [requirements, setRequirements] = useState('')
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const today = getLocalDate()

  useEffect(() => {
    const query = new URLSearchParams(location.search)
    const aliases = { Weddings: 'Wedding Events', 'Birthday Parties': 'Birthday Party' }
    const requestedType = query.get('eventType') || ''
    const canonicalType = aliases[requestedType] || requestedType
    const matchingType = availableEventTypes.find((type) => type.toLowerCase() === canonicalType.toLowerCase()) || ''
    const eventTitle = query.get('eventTitle') || ''
    setSelectedEventType(matchingType)
    setRequirements(eventTitle ? `I'm enquiring about: ${eventTitle}` : '')
  }, [eventTypeOptionsKey, location.search])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    const form = event.currentTarget
    const formData = new FormData(form)
    const payload = Object.fromEntries(formData.entries())
    payload.name = String(payload.name || '').trim()
    payload.phone = String(payload.phone || '').trim()
    payload.email = String(payload.email || '').trim()
    payload.eventType = String(payload.eventType || '').trim()
    payload.guestCount = Number(payload.guestCount)
    payload.requirements = String(payload.requirements || '').trim()

    setNotice('')
    setNoticeType('')
    setIsSubmitting(true)
    try {
      await apiRequest('/public/enquiries', { method: 'POST', body: payload })
      form.reset()
      setSelectedEventType('')
      setRequirements('')
      setNotice('Thank you! Your event enquiry has been received. Our team will contact you shortly.')
      setNoticeType('success')
    } catch (error) {
      setNotice(error.message)
      setNoticeType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="book-event-page">
      <section className="book-event-hero" aria-labelledby="book-event-heading">
        <div className="book-event-hero-image" aria-hidden="true">
          <img src={bookEventHeaderImage} alt="" />
        </div>
        <div className="book-event-hero-inner">
          <div className="book-event-hero-copy">
            <h1 id="book-event-heading">
              <span>Book Your </span>
              <em>Event</em>
            </h1>
            <span className="book-event-rule" aria-hidden="true" />
            <p>
              {content['booking.intro']}
            </p>
          </div>
        </div>
        <svg
          className="book-event-wave"
          viewBox="0 0 760 72"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M-8 43C67 22 120 22 198 42s130 20 205 1 128-21 202-2 111 17 163-1" />
        </svg>
      </section>

      <section className="book-event-introduction" aria-labelledby="book-event-intro-heading">
        <header className="book-event-section-heading">
          <h2 id="book-event-intro-heading">Let&apos;s Plan Your Perfect Celebration</h2>
          <span className="book-event-rule" aria-hidden="true" />
        </header>

        <div className="book-event-introduction-grid">
          <div className="book-event-introduction-copy">
            <h3>Your Celebration, Our Passion</h3>
            <p>
              {content['booking.intro.details'] || 'From elegant weddings and corporate gatherings to birthdays and intimate family celebrations, Masha Catering & Events brings thoughtfully prepared food and warm hospitality to every occasion.'}
            </p>
            <p>
              Share your event details through the booking form below. Our team will connect with
              you to discuss your requirements, menu preferences and catering arrangements.
            </p>
          </div>
          <figure className="book-event-chef">
            <img
              src={bookEventChefImage}
              alt="Smiling chef presenting a plate of desserts"
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>
      </section>

      <section className="book-event-enquiry-section" aria-labelledby="event-enquiry-heading">
        <div className="book-event-enquiry-layout">
          <figure className="book-event-enquiry-photo">
            <img
              src={eventDiningImage}
              alt="An elegant outdoor dining table prepared for a catered celebration"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <div className="book-event-form-panel">
            <h2 id="event-enquiry-heading">Event Enquiry</h2>
            <form
              className="book-event-form"
              onSubmit={handleSubmit}
              onChange={() => {
                if (notice) setNotice('')
                if (noticeType) setNoticeType('')
              }}
            >
              <div className="book-event-form-grid">
                <FormField id="event-name" label="Full Name" required icon={UserRound}>
                  <input
                    id="event-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength="120"
                    placeholder="Full Name"
                    required
                  />
                </FormField>

                <FormField id="event-phone" label="Phone Number" required icon={Phone}>
                  <input
                    id="event-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    minLength="7"
                    maxLength="24"
                    pattern="\+?[0-9]{7,15}"
                    title="Enter 7 to 15 digits, optionally preceded by a plus sign."
                    placeholder="Phone Number"
                    required
                  />
                </FormField>

                <FormField id="event-email" label="Email Address" icon={Mail}>
                  <input
                    id="event-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength="254"
                    placeholder="Email Address"
                  />
                </FormField>

                <FormField id="event-type" label="Event Type" required icon={ChevronDown}>
                  <select id="event-type" name="eventType" value={selectedEventType} onChange={(event) => setSelectedEventType(event.target.value)} required>
                    <option value="" disabled>Event Type</option>
                    {!availableEventTypes.length && <option value="" disabled>No published event categories available</option>}
                    {availableEventTypes.map((eventType) => (
                      <option key={eventType} value={eventType}>{eventType}</option>
                    ))}
                  </select>
                </FormField>

                <FormField id="event-date" label="Preferred Event Date" required icon={CalendarDays}>
                  <input
                    id="event-date"
                    name="eventDate"
                    type="date"
                    min={today}
                    required
                  />
                </FormField>

                <FormField id="event-guests" label="Number of Guests" required icon={UsersRound}>
                  <input
                    id="event-guests"
                    name="guestCount"
                    type="number"
                    min="1"
                    max="100000"
                    step="1"
                    inputMode="numeric"
                    placeholder="Number of Guests"
                    required
                  />
                </FormField>

                <FormField
                  id="event-requirements"
                  label="Additional Requirements (Optional)"
                  icon={MessageCircle}
                  className="book-event-field--wide book-event-field--textarea"
                >
                  <textarea
                    id="event-requirements"
                    name="requirements"
                    rows="2"
                    maxLength="2000"
                    placeholder="Additional Requirements (Optional)"
                    value={requirements}
                    onChange={(event) => setRequirements(event.target.value)}
                  />
                </FormField>
              </div>

              <div className="book-event-form-footer">
                {notice && <p className={`book-event-form-notice${noticeType === 'success' ? ' is-success' : ''}`} role={noticeType === 'success' ? 'status' : 'alert'}>{notice}</p>}
                <button className="book-event-submit" type="submit" disabled={isSubmitting}>
                  <span>{isSubmitting ? 'Sending…' : 'Submit Enquiry'}</span>
                  <ArrowRight aria-hidden="true" size={18} strokeWidth={1.8} />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
