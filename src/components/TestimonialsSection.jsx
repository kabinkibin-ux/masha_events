import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { apiRequest } from '../services/api.js'
import { usePublicContent } from '../services/publicData.js'
import { PencilLine, Send, X } from 'lucide-react'
import './TestimonialsSection.css'

const fallbackTestimonials = [
  {
    id: 'fallback-priya-arjun',
    quote: 'The food was absolutely amazing and the team was so professional. Every detail was taken care of perfectly!',
    name: 'Priya & Arjun',
    event: 'Wedding Celebration',
  },
  {
    id: 'fallback-sample-1',
    quote: 'Sample review text for layout preview only. Replace with an approved client review before publishing.',
    name: 'Sample Reviewer 1',
    event: 'Design placeholder',
    isPlaceholder: true,
  },
  {
    id: 'fallback-sample-2',
    quote: 'Placeholder testimonial copy to preview the card layout. Add verified customer feedback before publication.',
    name: 'Sample Reviewer 2',
    event: 'Design placeholder',
    isPlaceholder: true,
  },
]

const reviewSectionDefaults = {
  'home.reviews.heading': 'What Our Clients Say About Us.',
  'home.reviews.description': 'Real experiences from the people who celebrated with Masha.',
}

function ReviewModal({ onClose, triggerButtonRef, onPublished }) {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ratingError, setRatingError] = useState(false)
  const dialogRef = useRef(null)
  const starRefs = useRef([])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.querySelector('input')?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusableElements = dialogRef.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      )
      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement?.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      triggerButtonRef.current?.focus()
    }
  }, [triggerButtonRef, onClose])

  const handleRatingKeyDown = (event, value) => {
    let nextRating = value
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') nextRating = Math.min(5, value + 1)
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') nextRating = Math.max(1, value - 1)
    else if (event.key === 'Home') nextRating = 1
    else if (event.key === 'End') nextRating = 5
    else return

    event.preventDefault()
    setRating(nextRating)
    setRatingError(false)
    setMessage('')
    starRefs.current[nextRating - 1]?.focus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!rating) {
      setRatingError(true)
      setMessage('Please choose a rating to continue.')
      setMessageType('error')
      starRefs.current[0]?.focus()
      return
    }

    const form = event.currentTarget
    const formData = new FormData(form)
    const payload = {
      name: String(formData.get('name') || '').trim(),
      eventType: String(formData.get('eventType') || '').trim(),
      rating,
      review: String(formData.get('review') || '').trim(),
    }

    setRatingError(false)
    setMessage('')
    setMessageType('')
    setIsSubmitting(true)
    try {
      await apiRequest('/public/reviews', { method: 'POST', body: payload })
      form.reset()
      setRating(0)
      setHoveredRating(0)
      setMessage('Thank you! Your review has been submitted and is awaiting approval.')
      setMessageType('success')
      await onPublished()
    } catch (error) {
      setMessage(error.message)
      setMessageType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="review-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="review-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        aria-describedby="review-modal-description"
      >
        <button
          type="button"
          className="review-modal-close"
          aria-label="Close review form"
          onClick={onClose}
        >
          <X size={25} strokeWidth={1.6} aria-hidden="true" />
        </button>
        <svg className="review-modal-botanical review-modal-botanical--top" viewBox="0 0 190 190" fill="none" aria-hidden="true">
          <g>
            <path d="M8 180C46 142 89 96 178 10" />
            <path d="M41 147c-23-1-35-12-39-31 20 1 34 12 39 31Z" />
            <path d="M73 116c-4-21 4-36 21-48 4 20-4 36-21 48Z" />
            <path d="M105 85c-21-1-35-11-41-29 20 2 34 11 41 29Z" />
            <path d="M77 119c19 2 32 12 38 29-19-2-32-12-38-29Z" />
          </g>
        </svg>
        <svg className="review-modal-botanical review-modal-botanical--bottom" viewBox="0 0 190 190" fill="none" aria-hidden="true">
          <g>
            <path d="M8 180C46 142 89 96 178 10" />
            <path d="M41 147c-23-1-35-12-39-31 20 1 34 12 39 31Z" />
            <path d="M73 116c-4-21 4-36 21-48 4 20-4 36-21 48Z" />
            <path d="M105 85c-21-1-35-11-41-29 20 2 34 11 41 29Z" />
            <path d="M77 119c19 2 32 12 38 29-19-2-32-12-38-29Z" />
          </g>
        </svg>

        <header className="review-modal-header">
          <span className="review-modal-emblem" aria-hidden="true">“</span>
          <h2 id="review-modal-title">Share Your <span>Experience</span></h2>
          <p id="review-modal-description">
            We&apos;d love to hear about your experience with Masha Catering &amp; Events.
          </p>
        </header>

        <form
          className="review-form"
          onSubmit={handleSubmit}
          onChange={() => {
            if (message) setMessage('')
            if (messageType) setMessageType('')
          }}
        >
          <div className="review-form-fields">
            <label className="review-form-field">
              <span>Your Name <span className="review-required">*</span></span>
              <input name="name" type="text" placeholder="Enter your name" autoComplete="name" required />
            </label>
            <label className="review-form-field">
              <span>Event Type <span className="review-required">*</span></span>
              <select name="eventType" defaultValue="" required>
                <option value="" disabled>Select event type</option>
                <option>Wedding Events</option>
                <option>Corporate Events</option>
                <option>Engagement</option>
                <option>Birthday Party</option>
                <option>Baby Shower</option>
                <option>Housewarming</option>
              </select>
            </label>
          </div>

          <fieldset className="review-rating" aria-invalid={ratingError}>
            <legend>Rating <span className="review-required">*</span></legend>
            <div
              className="review-stars"
              role="radiogroup"
              aria-label="Rating"
              aria-required="true"
              aria-invalid={ratingError}
              aria-describedby={ratingError ? 'review-rating-error' : undefined}
              onMouseLeave={() => setHoveredRating(0)}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  type="button"
                  key={value}
                  ref={(element) => { starRefs.current[value - 1] = element }}
                  className="review-star"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                  tabIndex={rating === value || (!rating && value === 1) ? 0 : -1}
                  onClick={() => {
                    setRating(value)
                    setRatingError(false)
                    setMessage('')
                  }}
                  onMouseEnter={() => setHoveredRating(value)}
                  onKeyDown={(event) => handleRatingKeyDown(event, value)}
                >
                  <span aria-hidden="true">{value <= (hoveredRating || rating) ? '★' : '☆'}</span>
                </button>
              ))}
            </div>
            {ratingError && <span className="review-rating-error" id="review-rating-error">A rating is required.</span>}
          </fieldset>

          <label className="review-form-field review-form-review">
            <span>Your Review <span className="review-required">*</span></span>
            <textarea
              name="review"
              placeholder="Tell us about your experience..."
              minLength={10}
              maxLength={1000}
              required
            />
          </label>

          {message && <p className={`review-form-message${messageType === 'success' ? ' is-success' : ''}`} role={messageType === 'success' ? 'status' : 'alert'}>{message}</p>}
          <button className="review-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : 'Submit Review'} <Send size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>,
    document.body,
  )
}

const getRequestedCardsPerSlide = () => {
  if (window.matchMedia('(max-width: 680px)').matches) return 1
  if (window.matchMedia('(max-width: 1023px)').matches) return 2
  return 3
}

const getInitials = (name) => name.match(/\b[A-Za-z]/g)?.slice(0, 2).join('').toUpperCase() ?? ''

function TestimonialCard({ testimonial, cardKey }) {
  const quoteRef = useRef(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isClamped, setIsClamped] = useState(false)

  useLayoutEffect(() => {
    const quote = quoteRef.current
    if (!quote) return

    if (isExpanded) {
      setIsClamped(true)
      return
    }

    const updateClamping = () => {
      setIsClamped(quote.scrollHeight > quote.clientHeight + 1)
    }
    updateClamping()

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateClamping)
      : null
    observer?.observe(quote)
    window.addEventListener('resize', updateClamping)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateClamping)
    }
  }, [testimonial.quote, isExpanded])

  return (
    <article className="testimonial-card" key={cardKey}>
      <span className="testimonial-quote-mark" aria-hidden="true">“</span>
      <blockquote className="testimonial-quote">
        <p
          ref={quoteRef}
          className={isExpanded ? 'is-expanded' : ''}
        >
          {testimonial.quote}
        </p>
      </blockquote>
      {isClamped && (
        <button
          type="button"
          className="testimonial-read-more"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? 'Read Less' : 'Read More'}
        </button>
      )}
      {testimonial.isPlaceholder && (
        <p className="testimonial-sample-note">SAMPLE REVIEW - DESIGN ONLY</p>
      )}
      <span className="testimonial-card-divider" aria-hidden="true" />
      <div className="testimonial-reviewer">
        <span className="testimonial-avatar" aria-hidden="true">
          {getInitials(testimonial.name)}
        </span>
        <div className="testimonial-reviewer-details">
          <p className="testimonial-name">{testimonial.name}</p>
          <p className="testimonial-event">{testimonial.event}</p>
        </div>
      </div>
    </article>
  )
}

export default function TestimonialsSection() {
  const content = usePublicContent(reviewSectionDefaults)
  const [testimonials, setTestimonials] = useState(() => fallbackTestimonials.filter(({ isPlaceholder }) => !isPlaceholder))
  const [activeIndex, setActiveIndex] = useState(0)
  const [requestedCardsPerSlide, setRequestedCardsPerSlide] = useState(getRequestedCardsPerSlide)
  const [isReviewOpen, setIsReviewOpen] = useState(false)
  const touchStartX = useRef(null)
  const reviewButtonRef = useRef(null)
  const closeReview = useCallback(() => setIsReviewOpen(false), [])
  const cardsPerSlide = Math.min(requestedCardsPerSlide, Math.max(testimonials.length, 1))
  const maxIndex = Math.max(0, testimonials.length - cardsPerSlide)
  const currentIndex = Math.min(activeIndex, maxIndex)
  const hasMultipleTestimonials = testimonials.length > cardsPerSlide
  const slideStarts = testimonials.length
    ? Array.from({ length: maxIndex + 1 }, (_, index) => index)
    : []

  const loadPublishedReviews = useCallback(async () => {
    try {
      const data = await apiRequest('/public/reviews')
      const reviews = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []
      const approvedReviews = reviews
        .filter((review) => !review.status || ['approved', 'published'].includes(String(review.status).toLowerCase()))
        .map((review, index) => ({
          id: review.id || review._id || `review-${index}`,
          quote: review.review || review.message || '',
          name: review.name,
          event: review.eventType || review.event || '',
        }))
        .filter((review) => review.name && review.quote)
      setTestimonials(approvedReviews)
    } catch (error) {
      console.error('Unable to load approved client reviews; keeping existing review content.', error)
      setTestimonials(fallbackTestimonials.filter(({ isPlaceholder }) => !isPlaceholder))
    }
  }, [])

  useEffect(() => { loadPublishedReviews() }, [loadPublishedReviews])

  useEffect(() => {
    const updateCardsPerSlide = () => setRequestedCardsPerSlide(getRequestedCardsPerSlide())
    window.addEventListener('resize', updateCardsPerSlide)
    return () => window.removeEventListener('resize', updateCardsPerSlide)
  }, [])

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, maxIndex))
  }, [maxIndex])

  const moveTo = useCallback((nextIndex) => {
    setActiveIndex(Math.max(0, Math.min(maxIndex, nextIndex)))
  }, [maxIndex])

  const handleKeyDown = (event) => {
    if (!hasMultipleTestimonials || event.defaultPrevented) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveTo(currentIndex - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveTo(currentIndex + 1)
    }
  }

  const handleTouchEnd = (event) => {
    const startX = touchStartX.current
    const endX = event.changedTouches[0]?.clientX
    touchStartX.current = null
    if (startX === null || endX === undefined || !hasMultipleTestimonials) return

    const distance = endX - startX
    if (Math.abs(distance) > 40) moveTo(currentIndex + (distance > 0 ? -1 : 1))
  }

  return (
    <section
      className="testimonials-section"
      aria-label="Customer testimonials"
      aria-roledescription="carousel"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div className="testimonials-container">
        <header className="testimonials-heading">
          <p className="testimonials-eyebrow">Testimonials</p>
          <h2>{content['home.reviews.heading']}</h2>
          <p className="testimonials-subtitle">{content['home.reviews.description']}</p>
        </header>

        <div className={`testimonials-carousel${hasMultipleTestimonials ? '' : ' testimonials-carousel--single'}`}>
          {hasMultipleTestimonials && (
            <button
              type="button"
              className="testimonials-arrow"
              aria-label="Previous reviews"
              onClick={() => moveTo(currentIndex - 1)}
              disabled={currentIndex === 0}
            >
              <span aria-hidden="true">‹</span>
            </button>
          )}

          <div
            className="testimonials-viewport"
            onTouchStart={(event) => {
              touchStartX.current = event.changedTouches[0]?.clientX ?? null
            }}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="testimonials-track"
              style={{
                transform: `translateX(-${currentIndex * 100}%)`,
              }}
            >
              {slideStarts.map((start) => {
                const slideReviews = testimonials.slice(start, start + cardsPerSlide)
                return (
                  <div
                    className={`testimonials-slide${cardsPerSlide === 1 ? ' testimonials-slide--single' : ''}`}
                    key={start}
                    style={{ '--visible-count': cardsPerSlide }}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`Reviews ${start + 1} to ${start + slideReviews.length} of ${testimonials.length}`}
                    aria-hidden={start !== currentIndex}
                  >
                    {slideReviews.map((testimonial, itemIndex) => {
                      const itemKey = `${start}-${testimonial.id || itemIndex}-${testimonial.name || 'reviewer'}-${itemIndex}`
                      return (
                        <TestimonialCard
                          testimonial={testimonial}
                          cardKey={itemKey}
                          key={itemKey}
                        />
                      )
                    })}
                  </div>
                )
              })}
            </div>
            {testimonials.length === 0 && (
              <p className="testimonials-empty">No client reviews have been shared yet.</p>
            )}
          </div>

          {hasMultipleTestimonials && (
            <button
              type="button"
              className="testimonials-arrow"
              aria-label="Next reviews"
              onClick={() => moveTo(currentIndex + 1)}
              disabled={currentIndex === maxIndex}
            >
              <span aria-hidden="true">›</span>
            </button>
          )}
        </div>

        {hasMultipleTestimonials && (
          <div className="testimonials-pagination" aria-label="Review pages">
            {slideStarts.map((start) => (
              <button
                type="button"
                key={start}
                className={`testimonials-dot${start === currentIndex ? ' is-active' : ''}`}
                aria-label={`Show review set ${start + 1}`}
                aria-current={start === currentIndex ? 'true' : undefined}
                onClick={() => moveTo(start)}
              />
            ))}
          </div>
        )}

        <div className="testimonials-write-review-wrap">
          <button
            type="button"
            className="testimonials-write-review"
            ref={reviewButtonRef}
            onClick={() => setIsReviewOpen(true)}
          >
            <PencilLine size={18} strokeWidth={1.7} aria-hidden="true" />
            Write a Review
          </button>
        </div>
      </div>
      {isReviewOpen && (
        <ReviewModal
          onClose={closeReview}
          triggerButtonRef={reviewButtonRef}
          onPublished={loadPublishedReviews}
        />
      )}
    </section>
  )
}
