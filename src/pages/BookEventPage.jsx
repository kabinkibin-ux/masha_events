import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import { apiRequest } from '../services/api.js'
import './BookEventPage.css'

const EVENT_TYPE_OPTIONS = [
  'Wedding',
  'Engagement',
  'Birthday',
  'Corporate Event',
  'Baby Shower',
  'House Warming',
  'Other',
]

const FOOD_PREFERENCE_OPTIONS = [
  'Vegetarian',
  'Non-Vegetarian',
  'Both',
  'Not Decided Yet',
]

const QUERY_EVENT_ALIASES = {
  weddings: 'Wedding',
  'wedding events': 'Wedding',
  engagement: 'Engagement',
  'birthday parties': 'Birthday',
  'birthday party': 'Birthday',
  birthday: 'Birthday',
  'corporate events': 'Corporate Event',
  'corporate event': 'Corporate Event',
  'baby shower': 'Baby Shower',
  housewarming: 'House Warming',
  'house warming': 'House Warming',
}

function getLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function createInitialFormState() {
  return {
    name: '',
    phone: '',
    email: '',
    eventType: '',
    eventDate: '',
    guestCount: '',
    location: '',
    foodPreference: 'Not Decided Yet',
    budget: '',
    requirements: '',
    addOns: [],
  }
}

function normalizePhonePayload(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[\s()-]/g, '').trim()
  if (!cleaned) return ''
  if (cleaned.startsWith('+')) return cleaned
  const digits = cleaned.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`
  return `+91${digits}`
}

function validateBookingForm(values, today) {
  const errors = {}
  const trimmedName = values.name.trim()
  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).'
  }

  const normalizedPhone = normalizePhonePayload(values.phone)
  const phoneDigits = normalizedPhone.replace(/\D/g, '')
  if (!values.phone.trim() || !/^\+[0-9]{7,15}$/.test(normalizedPhone) || phoneDigits.length < 10) {
    errors.phone = 'Enter a valid 10-digit phone number.'
  }

  const trimmedEmail = values.email.trim()
  if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.eventType) {
    errors.eventType = 'Please select an event type.'
  }

  if (!values.eventDate) {
    errors.eventDate = 'Please select an event date.'
  } else if (values.eventDate < today) {
    errors.eventDate = 'Please select today or a future date.'
  }

  const guests = Number(values.guestCount)
  if (!values.guestCount || !Number.isInteger(guests) || guests < 1 || guests > 100000) {
    errors.guestCount = 'Enter a valid number of guests (at least 1).'
  }

  if (values.location.trim().length < 2) {
    errors.location = 'Please enter the event location.'
  }

  return errors
}

function composeRequirementsText(values, packageName) {
  const metaLines = [
    `Event Location: ${values.location.trim()}`,
    `Food Preference: ${values.foodPreference || 'Not Decided Yet'}`,
  ]
  if (values.budget.trim()) {
    metaLines.push(`Estimated Budget: ${values.budget.trim()}`)
  }
  if (packageName) {
    metaLines.unshift(`Package: ${packageName}`)
    if (values.addOns.length) metaLines.push(`Selected Add-ons: ${values.addOns.join(', ')}`)
  }
  const extra = values.requirements.trim()
  const combined = extra ? `${metaLines.join('\n')}\n\n${extra}` : metaLines.join('\n')
  return combined.slice(0, 2000)
}

export default function BookEventPage() {
  const location = useLocation()
  const [values, setValues] = useState(createInitialFormState)
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const today = getLocalDate()
  const packageName = new URLSearchParams(location.search).get('package')?.trim().slice(0, 128)
  const packageAddOns = location.state?.packageAddOns ?? []

  useEffect(() => {
    setValues((current) => current.addOns.length ? { ...current, addOns: [] } : current)
  }, [location.key])

  useEffect(() => {
    const query = new URLSearchParams(location.search)
    const requestedType = (query.get('eventType') || '').trim()
    const eventTitle = (query.get('eventTitle') || '').trim()
    const mappedType = QUERY_EVENT_ALIASES[requestedType.toLowerCase()]
      || EVENT_TYPE_OPTIONS.find((opt) => opt.toLowerCase() === requestedType.toLowerCase())
      || ''

    if (mappedType || eventTitle) {
      setValues((current) => ({
        ...current,
        eventType: mappedType || current.eventType,
        requirements: eventTitle && !current.requirements
          ? `Enquiring about: ${eventTitle}`
          : current.requirements,
      }))
    }
  }, [location.search])

  const updateField = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: '' }))
    }
    if (notice) {
      setNotice('')
      setNoticeType('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    const errors = validateBookingForm(values, today)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setNotice('Please check the highlighted fields before submitting.')
      setNoticeType('error')
      return
    }

    const payload = {
      name: values.name.trim(),
      phone: normalizePhonePayload(values.phone),
      email: values.email.trim(),
      eventType: values.eventType,
      eventDate: values.eventDate,
      guestCount: Number(values.guestCount),
      requirements: composeRequirementsText(values, packageName),
    }

    setNotice('')
    setNoticeType('')
    setIsSubmitting(true)

    try {
      await apiRequest('/public/enquiries', { method: 'POST', body: payload })
      setValues(createInitialFormState())
      setFieldErrors({})
      setNotice('Thank you! Your booking request has been received. Our team will contact you shortly.')
      setNoticeType('success')
    } catch (error) {
      setNotice(error.message || 'Unable to submit your booking request right now. Please try again.')
      setNoticeType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="book-event-page">
      <div className="book-event-container">
        <header className="book-event-header">
          <p className="book-event-label">MASHA CATERING &amp; EVENTS</p>
          <h1>Let&apos;s Plan Your Event</h1>
          <p className="book-event-subtitle">
            Share your requirements. We&apos;ll take care of the rest.
          </p>
          <span className="book-event-header-rule" aria-hidden="true" />
        </header>

        <form className="book-event-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="book-event-section">
            <legend className="book-event-section-title">Personal Details</legend>
            <div className="book-event-grid">
              <div className="book-event-field">
                <label htmlFor="booking-name">
                  Full Name <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="booking-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={120}
                  placeholder="Enter your full name"
                  value={values.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'booking-name-error' : undefined}
                  required
                />
                {fieldErrors.name && (
                  <p className="book-event-error" id="booking-name-error">{fieldErrors.name}</p>
                )}
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-phone">
                  Phone Number <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <div className={`book-event-phone-wrap${fieldErrors.phone ? ' is-invalid' : ''}`}>
                  <span className="book-event-country-code" aria-hidden="true">+91</span>
                  <input
                    id="booking-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel-national"
                    maxLength={15}
                    inputMode="tel"
                    placeholder="98765 43210"
                    value={values.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'booking-phone-error' : undefined}
                    required
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="book-event-error" id="booking-phone-error">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="book-event-field book-event-field--full">
                <label htmlFor="booking-email">
                  Email Address <span className="book-event-optional">(Optional)</span>
                </label>
                <input
                  id="booking-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'booking-email-error' : undefined}
                />
                {fieldErrors.email && (
                  <p className="book-event-error" id="booking-email-error">{fieldErrors.email}</p>
                )}
              </div>
            </div>
          </fieldset>

          <hr className="book-event-divider" />

          <fieldset className="book-event-section">
            <legend className="book-event-section-title">Event Details</legend>
            <div className="book-event-grid">
              {packageName && (
                <div className="book-event-field book-event-field--full">
                  <label htmlFor="booking-package">Selected Package</label>
                  <input id="booking-package" type="text" value={packageName} readOnly />
                </div>
              )}
              <div className="book-event-field">
                <label htmlFor="booking-event-type">
                  Event Type <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <select
                  id="booking-event-type"
                  name="eventType"
                  value={values.eventType}
                  onChange={(e) => updateField('eventType', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.eventType)}
                  aria-describedby={fieldErrors.eventType ? 'booking-event-type-error' : undefined}
                  required
                >
                  <option value="" disabled>Select event type</option>
                  {EVENT_TYPE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
                {fieldErrors.eventType && (
                  <p className="book-event-error" id="booking-event-type-error">{fieldErrors.eventType}</p>
                )}
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-date">
                  Event Date <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="booking-date"
                  name="eventDate"
                  type="date"
                  min={today}
                  value={values.eventDate}
                  onChange={(e) => updateField('eventDate', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.eventDate)}
                  aria-describedby={fieldErrors.eventDate ? 'booking-date-error' : undefined}
                  required
                />
                {fieldErrors.eventDate && (
                  <p className="book-event-error" id="booking-date-error">{fieldErrors.eventDate}</p>
                )}
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-guests">
                  Number of Guests <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="booking-guests"
                  name="guestCount"
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  inputMode="numeric"
                  placeholder="e.g. 250"
                  value={values.guestCount}
                  onChange={(e) => updateField('guestCount', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.guestCount)}
                  aria-describedby={fieldErrors.guestCount ? 'booking-guests-error' : undefined}
                  required
                />
                {fieldErrors.guestCount && (
                  <p className="book-event-error" id="booking-guests-error">{fieldErrors.guestCount}</p>
                )}
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-location">
                  Event Location <span className="book-event-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="booking-location"
                  name="location"
                  type="text"
                  maxLength={180}
                  placeholder="City or venue name"
                  value={values.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.location)}
                  aria-describedby={fieldErrors.location ? 'booking-location-error' : undefined}
                  required
                />
                {fieldErrors.location && (
                  <p className="book-event-error" id="booking-location-error">{fieldErrors.location}</p>
                )}
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-food-preference">Food Preference</label>
                <select
                  id="booking-food-preference"
                  name="foodPreference"
                  value={values.foodPreference}
                  onChange={(e) => updateField('foodPreference', e.target.value)}
                >
                  {FOOD_PREFERENCE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="book-event-field">
                <label htmlFor="booking-budget">
                  Estimated Budget <span className="book-event-optional">(Optional)</span>
                </label>
                <input
                  id="booking-budget"
                  name="budget"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. ₹2,50,000"
                  value={values.budget}
                  onChange={(e) => updateField('budget', e.target.value)}
                />
              </div>
            </div>
          </fieldset>

          <hr className="book-event-divider" />

          {packageName && packageAddOns.length > 0 && (
            <>
              <fieldset className="book-event-section">
                <legend className="book-event-section-title">Optional Add-ons</legend>
                <div className="book-event-grid book-event-add-ons">
                  {packageAddOns.map((item) => (
                    <label key={item}>
                      <input
                        type="checkbox"
                        checked={values.addOns.includes(item)}
                        onChange={(event) => updateField('addOns', event.target.checked
                          ? [...values.addOns, item]
                          : values.addOns.filter((selected) => selected !== item))}
                      />
                      {item}
                    </label>
                  ))}
                </div>
              </fieldset>
              <hr className="book-event-divider" />
            </>
          )}

          <fieldset className="book-event-section">
            <legend className="book-event-section-title">Additional Requirements</legend>
            <div className="book-event-field book-event-field--full">
              <label htmlFor="booking-requirements" className="sr-only">
                Additional Requirements
              </label>
              <textarea
                id="booking-requirements"
                name="requirements"
                rows={4}
                maxLength={1600}
                placeholder="Tell us about your event and any special requirements..."
                value={values.requirements}
                onChange={(e) => updateField('requirements', e.target.value)}
              />
            </div>
          </fieldset>

          {notice && (
            <p
              className={`book-event-notice${noticeType === 'success' ? ' is-success' : ' is-error'}`}
              role={noticeType === 'success' ? 'status' : 'alert'}
            >
              {notice}
            </p>
          )}

          <div className="book-event-submit-wrap">
            <button className="book-event-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting Request…' : 'Submit Booking Request →'}
            </button>
            <p className="book-event-reassurance">
              Our team will contact you to discuss your requirements.
            </p>
          </div>
        </form>
      </div>
    </main>
  )
}
