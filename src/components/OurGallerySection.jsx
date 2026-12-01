import { Link } from 'react-router-dom'
import { usePublicContent, usePublicList } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import './OurGallerySection.css'
import galleryLeftPortrait from '../assets/gallery/gallery-left-portrait.webp'
import gardenDiningSetup from '../assets/gallery/garden-dining-setup.webp'
import galleryNightCateringEvent from '../assets/gallery/gallery-night-catering-event.webp'
import galleryRightLandscape from '../assets/gallery/gallery-right-landscape.webp'
import galleryRightPortrait from '../assets/gallery/gallery-right-portrait.webp'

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
          {[0, 1].map((column) => (
            <div className="our-gallery-column" key={column}>
              {displayPhotos.map((photo, index) => (
                (index === displayPhotos.length - 1 ? 1 : index % 2) === column && (
                  <figure
                    className={`our-gallery-item our-gallery-item--${photo.name}`}
                    key={photo.name}
                    style={{ order: index }}
                  >
                    <img
                      src={resolveMediaUrl(photo.src)}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        const fallbackSrc = photos[index]?.src
                        if (fallbackSrc && event.currentTarget.getAttribute('data-fallback-applied') !== 'true') {
                          event.currentTarget.setAttribute('data-fallback-applied', 'true')
                          event.currentTarget.src = fallbackSrc
                        }
                      }}
                    />
                  </figure>
                )
              ))}
            </div>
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
