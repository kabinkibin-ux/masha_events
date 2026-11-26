import { Link } from 'react-router-dom'
import { eventCategoryPath } from '../pages/EventCategoryPage.jsx'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import corporate from '../assets/gallery/pexels-vidalbalielojrfotografia-3376769.jpg'
import socialEvents from '../assets/gallery/Golden Garden Wedding Reception-5.png'
import premiumCatering from '../assets/gallery/pexels-ann-hannes-45017-36318467.jpg'
import privateCelebrations from '../assets/gallery/Opulent Gold-Toned Banquet Table-3.png'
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
            <img src={resolveMediaUrl(image)} alt={alt} loading={duplicate ? 'lazy' : undefined} decoding="async" draggable="false" />
            <span>{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function EventsWeCaterSection() {
  const content = usePublicContent(eventsContentDefaults)

  return (
    <section className="events-we-cater-section" aria-labelledby="events-we-cater-heading">
      <h2 className="events-we-cater-heading" id="events-we-cater-heading">
        {content['home.events.heading']}
      </h2>
      <div className="events-we-cater-viewport">
        <div className="events-we-cater-track">
          <ServiceSequence items={services} />
          <ServiceSequence items={services} duplicate />
        </div>
      </div>
    </section>
  )
}
