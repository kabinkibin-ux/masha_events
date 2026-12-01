import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Play, Video, Volume2, VolumeX } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './VideoTestimonialsSection.css'

function getList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results
  return []
}

function formatDuration(value) {
  const seconds = Number(value)
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const wholeSeconds = Math.floor(seconds)
  const hours = Math.floor(wholeSeconds / 3600)
  const minutes = Math.floor((wholeSeconds % 3600) / 60)
  const remainder = wholeSeconds % 60
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`
}

function getPosterUrl(video) {
  const posterUrl = video?.posterUrl ? resolveMediaUrl(video.posterUrl) : ''
  if (posterUrl) return posterUrl

  const videoUrl = resolveMediaUrl(video?.videoUrl)
  if (!/^\/videos\/testimonials\/testimonial-0[1-4]\.mp4$/i.test(videoUrl)) return ''
  return videoUrl.replace(/\.mp4$/i, '.webp')
}

function shouldAutoplay() {
  if (typeof window === 'undefined') return false
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const connection = typeof navigator === 'undefined' ? undefined : navigator.connection
  const reducedData = connection?.saveData ||
    ['slow-2g', '2g'].includes(connection?.effectiveType)
  return !reducedMotion && !reducedData
}

export default function VideoTestimonialsSection() {
  const [videos, setVideos] = useState([])
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [controlsVisible, setControlsVisible] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [playbackError, setPlaybackError] = useState('')
  const [durations, setDurations] = useState({})
  const [isPlayerVisible, setIsPlayerVisible] = useState(false)
  const [featuredSourceEnabled, setFeaturedSourceEnabled] = useState(false)
  const [autoplayAllowed, setAutoplayAllowed] = useState(shouldAutoplay)
  const playerRef = useRef(null)
  const playerContainerRef = useRef(null)
  const playerVisibleRef = useRef(false)
  const manualPauseRef = useRef(false)
  const autoplayAttemptedRef = useRef(false)
  const ignoredPauseEventsRef = useRef(new WeakSet())
  const manualPlayRequestedRef = useRef(false)
  const pendingPlayRef = useRef(null)

  useEffect(() => {
    let active = true
    apiRequest('/public/video-reviews')
      .then((data) => {
        const published = getList(data).filter((item) => item?.videoUrl)
        if (active) {
          setVideos(published)
          setFeaturedIndex(0)
        }
      })
      .catch((error) => {
        console.error('Unable to load public video testimonials.', error)
        if (active) setVideos([])
      })
    return () => { active = false }
  }, [])

  const currentIndex = Math.min(featuredIndex, Math.max(0, videos.length - 1))
  const featured = videos[currentIndex]
  const pageCount = Math.ceil(videos.length / 4)
  const activePage = Math.floor(currentIndex / 4)
  const featuredPoster = featured ? getPosterUrl(featured) : ''
  const thumbnails = featured
    ? Array.from({ length: Math.min(3, videos.length - 1) }, (_, offset) => (
      (currentIndex + offset + 1) % videos.length
    ))
    : []

  const pauseAndMute = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (!player.paused) {
      ignoredPauseEventsRef.current.add(player)
      player.pause()
    }
    player.muted = true
    setIsMuted(true)
  }, [])

  const requestPlayback = useCallback(async (automatic = false) => {
    const player = playerRef.current
    if (!player?.hasAttribute('src') || !player.paused || pendingPlayRef.current === player) return
    if (automatic) {
      if (!autoplayAllowed || !playerVisibleRef.current || manualPauseRef.current ||
        autoplayAttemptedRef.current || document.hidden) return
      autoplayAttemptedRef.current = true
      player.muted = true
      setIsMuted(true)
    }

    setPlaybackError('')
    pendingPlayRef.current = player
    try {
      await player.play()
      setControlsVisible(true)
    } catch (error) {
      if (error?.name !== 'AbortError' && !(automatic && error?.name === 'NotAllowedError')) {
        console.error('Unable to play this customer testimonial.', error)
        setPlaybackError('This video could not be played. Please try another testimonial.')
      }
    } finally {
      if (pendingPlayRef.current === player) pendingPlayRef.current = null
    }
  }, [autoplayAllowed])

  useEffect(() => {
    if (!featured || !playerContainerRef.current || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= 0.6
      if (visible === playerVisibleRef.current) return
      playerVisibleRef.current = visible
      setIsPlayerVisible(visible)
      if (!visible) {
        manualPauseRef.current = false
        autoplayAttemptedRef.current = false
        manualPlayRequestedRef.current = false
        pauseAndMute()
      }
    }, { threshold: [0, 0.6] })
    observer.observe(playerContainerRef.current)
    return () => observer.disconnect()
  }, [Boolean(featured), pauseAndMute])

  useEffect(() => {
    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const connection = typeof navigator === 'undefined' ? undefined : navigator.connection
    const updateAutoplayPreference = () => {
      const allowed = shouldAutoplay()
      if (!allowed && autoplayAllowed) {
        manualPauseRef.current = true
        manualPlayRequestedRef.current = false
        pauseAndMute()
      }
      setAutoplayAllowed(allowed)
    }

    motionPreference?.addEventListener('change', updateAutoplayPreference)
    connection?.addEventListener?.('change', updateAutoplayPreference)
    return () => {
      motionPreference?.removeEventListener('change', updateAutoplayPreference)
      connection?.removeEventListener?.('change', updateAutoplayPreference)
    }
  }, [autoplayAllowed, pauseAndMute])

  useEffect(() => {
    if (!isPlayerVisible || !autoplayAllowed || manualPauseRef.current || document.hidden) return
    const player = playerRef.current
    if (player) {
      player.muted = true
      setIsMuted(true)
    }
    if (!featuredSourceEnabled) {
      setFeaturedSourceEnabled(true)
      return
    }
    void requestPlayback(true)
  }, [autoplayAllowed, featured?.id, featuredSourceEnabled, isPlayerVisible, requestPlayback])

  useEffect(() => {
    if (!manualPlayRequestedRef.current || !featuredSourceEnabled) return
    const player = playerRef.current
    if (!player?.hasAttribute('src')) return
    manualPlayRequestedRef.current = false
    void requestPlayback()
  }, [featured?.id, featuredSourceEnabled, requestPlayback])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (!document.hidden) return
      manualPauseRef.current = true
      manualPlayRequestedRef.current = false
      pauseAndMute()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [pauseAndMute])

  useEffect(() => () => playerRef.current?.pause(), [])

  const selectVideo = useCallback((index) => {
    const player = playerRef.current
    if (player && !player.paused) {
      ignoredPauseEventsRef.current.add(player)
      player.pause()
    }
    if (player) player.muted = true
    manualPauseRef.current = false
    autoplayAttemptedRef.current = false
    manualPlayRequestedRef.current = false
    setIsMuted(true)
    setControlsVisible(false)
    setPlaybackError('')
    setFeaturedSourceEnabled(true)
    setFeaturedIndex(index)
  }, [])

  const toggleMute = () => {
    if (!playerRef.current) return
    playerRef.current.muted = !playerRef.current.muted
    setIsMuted(playerRef.current.muted)
  }

  const playFeatured = () => {
    if (!playerRef.current) return
    manualPauseRef.current = false
    setPlaybackError('')
    if (!featuredSourceEnabled || !playerRef.current.hasAttribute('src')) {
      manualPlayRequestedRef.current = true
      setFeaturedSourceEnabled(true)
      return
    }
    void requestPlayback()
  }

  const handleVideoDataLoaded = () => {
    if (playerVisibleRef.current && autoplayAllowed && !manualPauseRef.current) {
      void requestPlayback(true)
    }
  }

  const scrollToReviews = () => {
    const section = document.querySelector('.testimonials-section')
    if (!section) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  if (!videos.length) return null

  const durationFor = (video) => formatDuration(
    durations[video.id] ?? video.duration,
  )

  return (
    <section className="video-testimonials-section" aria-labelledby="video-testimonials-heading">
      <div className="video-testimonials-layout">
        <div className="video-testimonials-copy">
          <p className="video-testimonials-eyebrow">Video Testimonials</p>
          <h2 id="video-testimonials-heading">Stories From Our Happy Clients</h2>
          <p className="video-testimonials-description">
            Hear real experiences from our valued customers who trusted Masha Catering &amp; Events for their special occasions.
          </p>
          <button type="button" className="video-testimonials-reviews-link" onClick={scrollToReviews}>
            View All Reviews <ArrowRight size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="video-testimonials-gallery">
          <article className="video-testimonials-featured">
            <div className="video-testimonials-player" ref={playerContainerRef}>
              <video
                key={featured.id}
                ref={playerRef}
                src={featuredSourceEnabled ? resolveMediaUrl(featured.videoUrl) : undefined}
                poster={featuredPoster || undefined}
                preload="none"
                playsInline
                muted={isMuted}
                controls={controlsVisible}
                aria-label={`Video testimonial${featured.customerName ? ` from ${featured.customerName}` : ''}`}
                onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
                onPlay={() => {
                  setControlsVisible(true)
                }}
                onPause={(event) => {
                  if (ignoredPauseEventsRef.current.has(event.currentTarget)) {
                    ignoredPauseEventsRef.current.delete(event.currentTarget)
                  } else if (playerVisibleRef.current) {
                    manualPauseRef.current = true
                  }
                }}
                onLoadedData={handleVideoDataLoaded}
                onLoadedMetadata={(event) => {
                  const duration = event.currentTarget.duration
                  if (Number.isFinite(duration)) {
                    setDurations((current) => ({ ...current, [featured.id]: duration }))
                  }
                }}
                onError={() => {
                  setControlsVisible(false)
                  setPlaybackError('This video could not be loaded. Please try another testimonial.')
                }}
              />
              <button
                type="button"
                className="video-testimonials-mute"
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                aria-pressed={isMuted}
                onClick={toggleMute}
              >
                {isMuted
                  ? <VolumeX size={19} aria-hidden="true" />
                  : <Volume2 size={19} aria-hidden="true" />}
              </button>
              {!controlsVisible && (
                <button
                  type="button"
                  className="video-testimonials-play"
                  aria-label={`Play testimonial${featured.customerName ? ` from ${featured.customerName}` : ''}`}
                  onClick={playFeatured}
                >
                  <Play size={30} fill="currentColor" aria-hidden="true" />
                </button>
              )}
              <div className="video-testimonials-caption">
                <Video size={23} aria-hidden="true" />
                <div>
                  {featured.customerName && <strong>{featured.customerName}</strong>}
                  {featured.eventType && <span>{featured.eventType}</span>}
                </div>
                {durationFor(featured) && <time>{durationFor(featured)}</time>}
              </div>
            </div>
            {playbackError && <p className="video-testimonials-error" role="status">{playbackError}</p>}
          </article>

          {thumbnails.length > 0 && (
            <div className="video-testimonials-thumbnails" aria-label="More video testimonials">
              {thumbnails.map((index) => {
                const video = videos[index]
                const posterUrl = getPosterUrl(video)
                return (
                  <button
                    type="button"
                    className="video-testimonials-thumbnail"
                    key={video.id}
                    onClick={() => selectVideo(index)}
                    aria-label={`Feature testimonial${video.customerName ? ` from ${video.customerName}` : ''}${video.eventType ? `, ${video.eventType}` : ''}`}
                  >
                    <span className="video-testimonials-thumbnail-image">
                      {posterUrl && (
                        <img
                          src={posterUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          onError={(event) => {
                            event.currentTarget.style.visibility = 'hidden'
                          }}
                        />
                      )}
                      <span className="video-testimonials-thumbnail-play"><Play size={17} fill="currentColor" aria-hidden="true" /></span>
                    </span>
                    <span className="video-testimonials-thumbnail-caption">
                      <span>
                        {video.customerName && <strong>{video.customerName}</strong>}
                        {video.eventType && <span>{video.eventType}</span>}
                      </span>
                      {durationFor(video) && <time>{durationFor(video)}</time>}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {pageCount > 1 && (
            <nav className="video-testimonials-pagination" aria-label="Video testimonial pages">
              <button
                type="button"
                aria-label="Previous video testimonials"
                disabled={activePage === 0}
                onClick={() => selectVideo((activePage - 1) * 4)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              {Array.from({ length: pageCount }, (_, page) => (
                <button
                  type="button"
                  key={page}
                  className={page === activePage ? 'is-active' : ''}
                  aria-label={`Show video testimonial page ${page + 1}`}
                  aria-current={page === activePage ? 'page' : undefined}
                  onClick={() => selectVideo(page * 4)}
                />
              ))}
              <button
                type="button"
                aria-label="Next video testimonials"
                disabled={activePage >= pageCount - 1}
                onClick={() => selectVideo((activePage + 1) * 4)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </section>
  )
}
