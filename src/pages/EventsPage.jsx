import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import OurWorksHero from './OurWorksHero.jsx'
import { EMPTY_PUBLIC_LIST, usePublicList } from '../services/publicData.js'
import EventCategoryShowcase from './EventCategoryShowcase.jsx'
import EventsGallerySection from '../components/EventsGallerySection.jsx'
import './EventsPage.css'

const preferredOrder = ['weddings', 'birthday-parties', 'corporate-events', 'private-events']

export default function EventsPage() {
  const { items: categories, loading, error } = usePublicList('/public/event-categories', EMPTY_PUBLIC_LIST)
  const orderedCategories = [
    ...preferredOrder.flatMap((slug) => categories.filter((category) => category.slug === slug)),
    ...categories.filter(({ slug }) => !preferredOrder.includes(slug)),
  ]

  return (
    <div className="events-page">
      <OurWorksHero />

      <section id="our-works-categories" className={loading || error || !categories.length ? 'portfolio-listing' : undefined} aria-label="Event categories">
        {loading ? <p role="status">Loading event categories?</p> : error ? (
          <p role="alert">Event categories could not be loaded. Please try again.</p>
        ) : categories.length ? (
          orderedCategories.map((category, index) => (
            <EventCategoryShowcase key={category.slug} category={category} reversed={index % 2 !== 0} />
          ))
        ) : <p>No event categories are currently published.</p>}
      </section>

      <EventsGallerySection />
    </div>
  )
}
