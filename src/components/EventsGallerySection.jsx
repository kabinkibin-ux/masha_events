import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { EMPTY_PUBLIC_LIST, usePublicList } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './EventsGallerySection.css'

const slideProfiles = {
  1: [{ left: 28, width: 44, height: 88 }],
  2: [
    { left: 0, width: 45, height: 78 },
    { left: 55, width: 45, height: 78 },
  ],
  3: [
    { left: 0, width: 22, height: 68 },
    { left: 28, width: 44, height: 92 },
    { left: 78, width: 22, height: 68 },
  ],
  4: [
    { left: 0, width: 15, height: 58 },
    { left: 19, width: 29, height: 78 },
    { left: 52, width: 29, height: 78 },
    { left: 85, width: 15, height: 58 },
  ],
  5: [
    { left: 0, width: 14, height: 58 },
    { left: 16, width: 18, height: 74 },
    { left: 36, width: 28, height: 92 },
    { left: 66, width: 18, height: 74 },
    { left: 86, width: 14, height: 58 },
  ],
}

function getResponsiveSlideCount() {
  if (window.matchMedia('(max-width: 680px)').matches) return 1
  if (window.matchMedia('(max-width: 1023px)').matches) return 3
  return 5
}

export default function EventsGallerySection() {
  const galleryData = usePublicList('/public/gallery?placement=events-gallery', EMPTY_PUBLIC_LIST)
  const [maxVisible, setMaxVisible] = useState(5)
  const [activeIndex, setActiveIndex] = useState(null)
  const [failedPhotos, setFailedPhotos] = useState(() => new Set())
  const touchStartX = useRef(null)

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 680px)')
    const tabletQuery = window.matchMedia('(max-width: 1023px)')
    const updateSlideCount = () => setMaxVisible(getResponsiveSlideCount())

    updateSlideCount()
    mobileQuery.addEventListener('change', updateSlideCount)
    tabletQuery.addEventListener('change', updateSlideCount)

    return () => {
      mobileQuery.removeEventListener('change', updateSlideCount)
      tabletQuery.removeEventListener('change', updateSlideCount)
    }
  }, [])

  const photos = galleryData.items
    .filter((photo) => photo?.isPublished === true)
    .map((photo, index) => {
      const src = resolveMediaUrl(photo.url || photo.image || photo.path)
      if (!src) return null

      return {
        key: String(photo.id || photo._id || `${src}-${index}`),
        src,
        alt: photo.altText || photo.alt || photo.description || photo.title || 'Masha event gallery photograph',
      }
    })
    .filter((photo) => photo && !failedPhotos.has(photo.key))

  const visibleCount = Math.min(maxVisible, photos.length)
  const centerSlot = visibleCount === 2 ? 0 : Math.floor(visibleCount / 2)
  const initialIndex = Math.min(centerSlot, photos.length - 1)
  const currentIndex = photos.length
    ? (activeIndex === null ? initialIndex : activeIndex % photos.length)
    : 0

  useEffect(() => {
    if (!photos.length) {
      setActiveIndex(null)
      return
    }

    setActiveIndex((index) => index === null ? initialIndex : index % photos.length)
  }, [photos.length, initialIndex])

  if (!photos.length) return null

  const move = (step) => {
    if (photos.length < 2) return
    setActiveIndex((index) => ((index === null ? initialIndex : index) + step + photos.length) % photos.length)
  }

  const visibleSlides = Array.from({ length: visibleCount }, (_, slotIndex) => {
    const offset = slotIndex - centerSlot
    const index = (currentIndex + offset + photos.length) % photos.length
    const profile = visibleCount === 1 && maxVisible === 1
      ? { ...slideProfiles[1][0], left: 13, width: 74, height: 88 }
      : slideProfiles[visibleCount][slotIndex]
    return {
      photo: photos[index],
      index,
      slotIndex,
      profile,
      isActive: index === currentIndex,
    }
  })

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      move(1)
    }
  }

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return

    const distance = event.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1)
    touchStartX.current = null
  }

  const hideFailedPhoto = (key) => {
    setFailedPhotos((current) => {
      if (current.has(key)) return current
      return new Set([...current, key])
    })
  }

  return (
    <section className="events-page-gallery" aria-labelledby="events-page-gallery-heading">
      <div className="events-page-gallery-inner">
        <header className="events-page-gallery-heading">
          <div className="events-page-gallery-eyebrow">
            <span aria-hidden="true" />
            <p>OUR GALLERY</p>
            <span aria-hidden="true" />
          </div>
          <h2 id="events-page-gallery-heading">Moments of Celebration</h2>
        </header>

        <div
          className="events-page-gallery-carousel"
          role="region"
          aria-label="Event photo carousel"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => { touchStartX.current = null }}
        >
          <button
            className="events-page-gallery-arrow events-page-gallery-arrow--previous"
            type="button"
            aria-label="Previous gallery image"
            disabled={photos.length < 2}
            onClick={() => move(-1)}
          >
            <ArrowLeft aria-hidden="true" size={22} strokeWidth={1.8} />
          </button>

          <div className="events-page-gallery-stage" data-count={visibleCount}>
            {visibleSlides.map(({ photo, index, slotIndex, profile, isActive }) => (
              <figure
                className={`events-page-gallery-slide${isActive ? ' is-active' : ''}`}
                key={photo.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${photos.length}: ${photo.alt}`}
                style={{
                  left: `${profile.left}%`,
                  width: `${profile.width}%`,
                  height: `${profile.height}%`,
                }}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  onError={() => hideFailedPhoto(photo.key)}
                />
              </figure>
            ))}
          </div>

          <button
            className="events-page-gallery-arrow events-page-gallery-arrow--next"
            type="button"
            aria-label="Next gallery image"
            disabled={photos.length < 2}
            onClick={() => move(1)}
          >
            <ArrowRight aria-hidden="true" size={22} strokeWidth={1.8} />
          </button>
        </div>

        {photos.length > 1 && photos.length <= 8 && (
          <nav className="events-page-gallery-pagination" aria-label="Choose gallery image">
            {photos.map((photo, index) => (
              <button
                key={photo.key}
                type="button"
                className={index === currentIndex ? 'is-active' : ''}
                aria-label={`Show gallery image ${index + 1}`}
                aria-current={index === currentIndex ? 'true' : undefined}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </nav>
        )}
      </div>
    </section>
  )
}
