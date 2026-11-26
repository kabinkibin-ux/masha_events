import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import buffetImage from '../assets/gallery/buffet.jpg'
import weddingEntranceImage from '../assets/gallery/wedding-entrance.jpg'
import weddingStageImage from '../assets/gallery/wedding-stage.jpg'
import banquetImage from '../assets/gallery/Opulent Gold-Toned Banquet Table-3.png'
import tablesImage from '../assets/gallery/tables.jpg'
import gardenDiningImage from '../assets/gallery/garden-dining-setup.png'
import canapesImage from '../assets/gallery/canapes.jpg'
import birthdayImage from '../assets/gallery/birthday-party.jpg'
import birthdayCakeImage from '../assets/gallery/cake-fruit-pastry-raspberry-kj.jpg'
import gardenReceptionImage from '../assets/gallery/gallery-night-catering-event.png'
import celebrationImage from '../assets/gallery/event-celebration.jpg'
import premiumBuffetImage from '../assets/gallery/pexels-nosh-caterers-2148640437-30203314.jpg'
import platedMealImage from '../assets/gallery/pexels-ann-hannes-45017-36318467.jpg'
import { apiRequest } from '../services/api.js'
import { EMPTY_PUBLIC_LIST, usePublicList } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './EventCategoryPage.css'

const eventCategories = [
  {
    slug: 'weddings',
    aliases: ['Weddings', 'Wedding Events'],
    title: 'Weddings',
  },
  {
    slug: 'corporate-events',
    aliases: ['Corporate Events'],
    title: 'Corporate Events',
  },
  {
    slug: 'private-events',
    aliases: ['Private Events', 'Private Celebrations'],
    title: 'Private Events',
  },
  {
    slug: 'birthday-parties',
    aliases: ['Birthday Parties', 'Birthday Celebrations'],
    title: 'Birthday Parties',
  },
  {
    slug: 'social-events',
    aliases: ['Social Events'],
    title: 'Social Events',
  },
  {
    slug: 'premium-catering',
    aliases: ['Premium Catering'],
    title: 'Premium Catering',
  },
]

const engagementSampleEvents = [
  {
    id: 'sample-engagement-party',
    slug: 'engagement-party',
    title: 'Engagement Party',
    shortDescription: 'Celebrate your engagement with a welcoming menu, elegant table settings, and thoughtful service for family and friends.',
    coverImage: weddingEntranceImage,
  },
  {
    id: 'sample-engagement-reception',
    slug: 'engagement-reception',
    title: 'Engagement Reception',
    shortDescription: 'Mark the occasion with a relaxed reception featuring freshly prepared food and attentive hospitality.',
    coverImage: gardenReceptionImage,
  },
]

const sampleEventsByCategory = {
  engagement: engagementSampleEvents,
  encagement: engagementSampleEvents,
  weddings: [
    {
      id: 'sample-wedding-reception',
      slug: 'wedding-reception',
      title: 'Wedding Reception',
      shortDescription: 'A graceful reception with a thoughtfully planned menu, elegant table settings, and attentive hospitality for every guest.',
      coverImage: weddingEntranceImage,
    },
    {
      id: 'sample-wedding-celebration',
      slug: 'wedding-celebration',
      title: 'Wedding Celebration',
      shortDescription: 'Bring family and friends together for a memorable celebration with fresh cuisine and polished event service.',
      coverImage: weddingStageImage,
    },
  ],
  'corporate-events': [
    {
      id: 'sample-corporate-gala',
      slug: 'corporate-gala-dinner',
      title: 'Corporate Gala Dinner',
      shortDescription: 'An elevated dining experience with polished buffet service and seamless coordination for your company celebration.',
      coverImage: banquetImage,
    },
    {
      id: 'sample-conference-catering',
      slug: 'conference-catering',
      title: 'Conference Catering',
      shortDescription: 'Keep meetings and conferences running smoothly with well-timed refreshments and satisfying meals for every guest.',
      coverImage: tablesImage,
    },
  ],
  'private-events': [
    {
      id: 'sample-garden-celebration',
      slug: 'garden-celebration',
      title: 'Garden Celebration',
      shortDescription: 'Gather with family and friends over freshly prepared food, warm service, and an inviting garden setup.',
      coverImage: gardenDiningImage,
    },
    {
      id: 'sample-private-gathering',
      slug: 'private-gathering',
      title: 'Private Gathering',
      shortDescription: 'A relaxed menu and thoughtful hosting details make it easy to enjoy time with the people closest to you.',
      coverImage: canapesImage,
    },
  ],
  'birthday-parties': [
    {
      id: 'sample-milestone-birthday',
      slug: 'milestone-birthday-party',
      title: 'Milestone Birthday Party',
      shortDescription: 'Celebrate a special year with a festive menu, a beautiful dessert table, and thoughtful details for every age.',
      coverImage: birthdayImage,
    },
    {
      id: 'sample-birthday-dessert-table',
      slug: 'birthday-dessert-table',
      title: 'Birthday Dessert Table',
      shortDescription: 'Finish the celebration on a sweet note with a colorful spread of cakes and freshly prepared treats.',
      coverImage: birthdayCakeImage,
    },
  ],
  'social-events': [
    {
      id: 'sample-garden-reception',
      slug: 'evening-garden-reception',
      title: 'Evening Garden Reception',
      shortDescription: 'Enjoy a relaxed gathering with delicious bites, welcoming service, and a charming outdoor setting.',
      coverImage: gardenReceptionImage,
    },
    {
      id: 'sample-social-celebration',
      slug: 'social-celebration',
      title: 'Social Celebration',
      shortDescription: 'Bring guests together over a generous menu and attentive service, tailored to the spirit of your occasion.',
      coverImage: celebrationImage,
    },
  ],
  'premium-catering': [
    {
      id: 'sample-signature-buffet',
      slug: 'signature-buffet-experience',
      title: 'Signature Buffet Experience',
      shortDescription: 'A curated selection of freshly prepared dishes presented with refined service for your special occasion.',
      coverImage: premiumBuffetImage,
    },
    {
      id: 'sample-plated-dinner',
      slug: 'chef-curated-dinner',
      title: 'Chef-Curated Dinner',
      shortDescription: 'Thoughtful courses, elegant presentation, and attentive hospitality create a memorable dining experience.',
      coverImage: platedMealImage,
    },
  ],
}

export function eventCategoryPath(title) {
  const category = eventCategories.find((item) => item.aliases.includes(title))
  return category ? `/events/${category.slug}` : '/events'
}

export default function EventCategoryPage() {
  const { categorySlug } = useParams()
  const eventData = usePublicList('/public/events', EMPTY_PUBLIC_LIST)
  const [individualEvents, setIndividualEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState('')

  const normalizedCategorySlug = String(categorySlug || '').toLowerCase().trim()
  const fallbackCategory = eventCategories.find((item) => String(item.slug || '').toLowerCase() === normalizedCategorySlug)
  const managedCategory = eventData.items.find((item) => (
    item.isPublished === true && String(item.slug || '').toLowerCase() === normalizedCategorySlug
  ))

  const category = managedCategory
    ? {
      ...fallbackCategory,
      ...managedCategory,
      title: managedCategory.title || managedCategory.name || fallbackCategory?.title || 'Event',
    }
    : fallbackCategory || null
  const sampleEvents = sampleEventsByCategory[normalizedCategorySlug] || []
  const categoryEvents = [
    ...individualEvents,
    ...sampleEvents.slice(0, Math.max(0, 3 - individualEvents.length)),
  ]

  useEffect(() => {
    let active = true
    setEventsLoading(true)
    setEventsError('')
    apiRequest(`/public/event-categories/${encodeURIComponent(normalizedCategorySlug)}/items`)
      .then((data) => {
        if (active) setIndividualEvents(Array.isArray(data) ? data : [])
      })
      .catch((error) => {
        if (!active) return
        setIndividualEvents([])
        if (error.status !== 404) setEventsError(error.message || 'Unable to load events for this category.')
      })
      .finally(() => {
        if (active) setEventsLoading(false)
      })
    return () => { active = false }
  }, [normalizedCategorySlug])

  useEffect(() => {
    if (!category) return undefined

    const previousTitle = document.title
    document.title = `${category.title} | Masha Catering & Events`
    return () => {
      document.title = previousTitle
    }
  }, [category])

  if (eventData.loading && !category) {
    return (
      <div className="event-category-page" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p className="event-category-empty" role="status">Loading category…</p>
      </div>
    )
  }

  if (!category) return <Navigate to="/events" replace />

  return (
    <div className="event-category-page">
      <section className="event-category-listing" aria-labelledby="event-category-listing-title">
        <div className="event-category-listing-inner">
          <p className="event-category-details-eyebrow">EVENT EXPERIENCES</p>
          <h1 id="event-category-listing-title">Events in {category.title}</h1>
          {eventsLoading ? (
            <p className="event-category-empty" role="status">Loading events…</p>
          ) : eventsError ? (
            <p className="event-category-empty" role="alert">{eventsError}</p>
          ) : categoryEvents.length ? (
            <div className="event-category-cards">
              {categoryEvents.map((item) => {
                const bookingUrl = `/book-event?eventType=${encodeURIComponent(item.category?.title || category.title)}&eventTitle=${encodeURIComponent(item.title)}`
                const eventUrl = item.id?.startsWith('sample-')
                  ? bookingUrl
                  : `/events/${category.slug || categorySlug}/${item.slug}`
                return (
                  <article className="event-category-card" key={item.id}>
                    <Link
                      to={eventUrl}
                      className="event-category-card-media"
                      aria-label={`View ${item.title} details`}
                    >
                      <img
                        src={resolveMediaUrl(item.coverImage || buffetImage)}
                        alt={item.title}
                        loading="lazy"
                        onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = buffetImage }}
                      />
                    </Link>
                    <div className="event-category-card-copy">
                      <h2><Link to={eventUrl}>{item.title}</Link></h2>
                      {(item.shortDescription || item.description) && (
                        <p>{item.shortDescription || item.description}</p>
                      )}
                      <Link className="event-category-book" to={bookingUrl}>
                        <span>Plan your {item.title}</span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="event-category-empty">No events have been added to this category yet.</p>
          )}
        </div>
      </section>

    </div>
  )
}