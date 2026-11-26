import { Link } from 'react-router-dom'
import { usePublicContent, usePublicList } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import '@fontsource/cormorant-garamond/400-italic.css'
import './OurGallerySection.css'
import galleryLeftPortrait from '../assets/gallery/gallery-left-portrait.png'
import gardenDiningSetup from '../assets/gallery/garden-dining-setup.png'
import galleryNightCateringEvent from '../assets/gallery/gallery-night-catering-event.png'
import galleryRightLandscape from '../assets/gallery/gallery-right-landscape.png'
import galleryRightPortrait from '../assets/gallery/gallery-right-portrait.png'

const photos = [
  {
    name: 'entrance',
    src: galleryLeftPortrait,
    alt: 'Plated entrée with vegetables on an elegantly set table with flowers',
  },
  {
    name: 'buffet',
    src: gardenDiningSetup,
    alt: 'Garden dining table with white flowers, green foliage, and string lights',
  },
  {
    name: 'stage',
    src: galleryNightCateringEvent,
    alt: 'Outdoor evening catering event with string lights, dining tables, candlelit lanterns, and a buffet tent',
  },
  {
    name: 'dining',
    src: galleryRightLandscape,
    alt: 'Banquet table with floral centerpiece in a chandelier-lit reception hall',
  },
  {
    name: 'celebration',
    src: galleryRightPortrait,
    alt: 'Outdoor wedding reception table beneath string lights and a floral arch',
  },
]

const galleryContentDefaults = {
  'home.gallery.heading': 'OUR GALLERY',
  'home.gallery.subtitle': 'Celebrations, Gatherings and Memorable Moments.',
}

function BotanicalSprig({ className }) {
  return (
    <svg
      aria-hidden="true"
      className={`our-gallery-sprig ${className}`}
      viewBox="0 0 80 90"
      fill="none"
    >
      <path d="M8 82C24 63 42 43 70 8" />
      <path d="M24 64C13 65 7 59 8 50C18 49 25 54 24 64Z" />
      <path d="M35 51C36 39 44 34 53 37C51 47 44 52 35 51Z" />
      <path d="M48 34C38 34 33 28 35 20C44 20 50 26 48 34Z" />
      <path d="M19 70C17 58 22 51 31 51C33 61 28 68 19 70Z" />
      <path d="M57 23C58 12 65 8 73 12C71 21 65 25 57 23Z" />
    </svg>
  )
}

export default function OurGallerySection() {
  const galleryData = usePublicList('/public/gallery?placement=home-gallery', photos)
  const content = usePublicContent(galleryContentDefaults)
  const uploadedPhotos = galleryData.available
    ? galleryData.items
      .filter((photo) => photo.isPublished !== false)
      .map((photo, index) => ({
        ...photo,
        src: photo.image || photo.url || photo.path || photos[index]?.src,
        alt: photo.altText || photo.alt || photo.description || photos[index]?.alt || 'Masha catered event',
      }))
      .filter((photo) => photo.src)
    : []
  const displayPhotos = photos.map((photo, index) => {
    const assignedPhoto = uploadedPhotos[index]
    return assignedPhoto ? { ...photo, src: assignedPhoto.src, alt: assignedPhoto.alt } : photo
  })

  return (
    <section aria-labelledby="our-gallery-heading" className="our-gallery-section">
      <div className="our-gallery-container">
        <header className="our-gallery-intro">
          <div className="our-gallery-kicker">
            <span aria-hidden="true" />
            <h2 id="our-gallery-heading">{content['home.gallery.heading']}</h2>
            <span aria-hidden="true" />
          </div>
          <p className="our-gallery-subtitle">
            {content['home.gallery.subtitle']}
          </p>
        </header>

        <div className="our-gallery-photo-row" role="group" aria-label="Masha event gallery">
          {displayPhotos.map((photo) => (
            <figure
              className={`our-gallery-item our-gallery-item--${photo.name}`}
              key={photo.name}
            >
              <img src={resolveMediaUrl(photo.src)} alt={photo.alt} loading="lazy" decoding="async" />
              {photo.name === 'entrance' && (
                <BotanicalSprig className="our-gallery-sprig--entrance" />
              )}
              {photo.name === 'buffet' && (
                <BotanicalSprig className="our-gallery-sprig--buffet" />
              )}
              {photo.name === 'celebration' && (
                <BotanicalSprig className="our-gallery-sprig--celebration" />
              )}
            </figure>
          ))}
        </div>
        <Link to="/events" className="our-gallery-link">
          <span>EXPLORE OUR GALLERY</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  )
}
