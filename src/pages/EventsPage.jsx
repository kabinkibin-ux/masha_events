import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import eventsHeroImage from '../assets/events-hero-chef.webp'
import { eventCategoryPath } from '../services/eventCategories.js'
import { EMPTY_PUBLIC_LIST, usePublicContent, usePublicList } from '../services/publicData.js'
import { eventCategoryImages, serviceImages } from '../services/defaultImageAssets.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import EventsGallerySection from '../components/EventsGallerySection.jsx'
import './EventsPage.css'

const eventsContentDefaults = {
  'events.intro': 'Celebrations we cater with care and taste.',
}

const eventCategories = [
  {
    slug: 'weddings',
    title: 'Weddings',
    image: eventCategoryImages.weddings,
    alt: 'An outdoor wedding reception with a floral arch and elegant dining tables',
  },
  {
    slug: 'corporate-events',
    title: 'Corporate Events',
    image: eventCategoryImages['corporate-events'],
    alt: 'A refined banquet table prepared for a formal event',
  },
  {
    slug: 'private-events',
    title: 'Private Events',
    image: eventCategoryImages['private-events'],
    alt: 'Carefully prepared canapes for a private celebration',
  },
  {
    slug: 'birthday-parties',
    title: 'Birthday Parties',
    image: eventCategoryImages['birthday-parties'],
    alt: 'A colorful birthday celebration with cake and decorations',
  },
]

const hiddenEventCategorySlugs = new Set(['asas', 'hj'])

export default function EventsPage() {
  const categoryData = usePublicList('/public/events', EMPTY_PUBLIC_LIST)
  const content = usePublicContent(eventsContentDefaults)
  const publicCategories = categoryData.items
    .filter((item) => item.isPublished === true)
    .map((item) => {
      const title = item.title || item.name || 'Event'
      const slug = item.slug || title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')
      const fallback = eventCategories.find((category) => category.title.toLowerCase() === title.toLowerCase())
      const engagementFallback = ['engagement', 'engagements', 'encagement'].includes(slug.toLowerCase())
        ? serviceImages.engagement
        : undefined
      return {
        ...item,
        title,
        slug,
        image: item.coverImage || item.image || item.imageUrl || fallback?.image || engagementFallback,
        description: item.shortDescription || item.description || '',
        alt: item.altText || item.alt || fallback?.alt || title,
      }
    })
    .filter((category) => !hiddenEventCategorySlugs.has(String(category.slug).toLowerCase()))

  return (
    <div className="events-page">
      <section className="events-hero" aria-labelledby="events-hero-heading">
        <div className="events-hero-inner">
          <div className="events-hero-copy">
            <h1 id="events-hero-heading">
              <span>Our </span>
              <em>Events</em>
            </h1>
            <span className="events-rule" aria-hidden="true" />
            <p>{content['events.intro']}</p>
          </div>
          <div className="events-hero-image" aria-hidden="true">
            <img src={eventsHeroImage} alt="" loading="eager" fetchPriority="high" decoding="async" />
          </div>
        </div>
        <svg className="events-hero-wave" viewBox="0 0 760 72" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-8 43C67 22 120 22 198 42s130 20 205 1 128-21 202-2 111 17 163-1" />
        </svg>
      </section>

      <section className="events-categories" aria-label="Event categories">
        <div className="events-category-list">
          {publicCategories.length ? (
            publicCategories.map((category) => {
              const categoryUrl = category.slug
                ? `/events/${category.slug}`
                : eventCategoryPath(category.title)

              return (
                <article className="events-category-row" key={category.slug || category.id || category.title}>
                  <div className="events-category-media">
                    <Link to={categoryUrl} aria-label={`Explore ${category.title} events`}>
                      {category.image && (
                        <img
                          src={resolveMediaUrl(category.image)}
                          alt={category.alt}
                          loading="lazy"
                          decoding="async"
                          onError={(event) => { event.currentTarget.style.display = 'none' }}
                        />
                      )}
                    </Link>
                  </div>
                  <div className="events-category-content">
                    <p className="events-category-label">EVENT CATEGORY</p>
                    <h2><Link to={categoryUrl}>{category.title}</Link></h2>
                    <span className="events-category-rule" aria-hidden="true" />
                    {category.description && <p className="events-category-description">{category.description}</p>}
                    <Link className="events-category-action" to={categoryUrl}>
                      Explore occasion <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              )
            })
          ) : (
            <p className="events-category-empty">
              No event categories are currently published.
            </p>
          )}
        </div>
      </section>

      <EventsGallerySection />
    </div>
  )
}
