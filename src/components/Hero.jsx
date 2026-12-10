import { useEffect, useRef, useState } from 'react'
import heroVideo1 from '../assets/videos/hero-video-1.mp4'
import heroPoster from '../assets/hero-poster.webp'
import logo from '../assets/masha-logo.png'

export default function Hero({ logoRef, logoTransitionStarted }) {
  const videoRef = useRef(null)
  const [videoPlaying, setVideoPlaying] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handlePlaying = () => setVideoPlaying(true)
    const handleError = () => setVideoPlaying(false)

    video.addEventListener('playing', handlePlaying)
    video.addEventListener('error', handleError)
    video.play().catch(() => setVideoPlaying(false))

    return () => {
      video.removeEventListener('playing', handlePlaying)
      video.removeEventListener('error', handleError)
      video.pause()
    }
  }, [])

  return (
    <section data-home-hero className="relative isolate h-[50vh] h-[50svh] min-h-[50svh] md:h-[100dvh] md:min-h-[100svh] overflow-hidden bg-[#000000]">
      <img
        src={heroPoster}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className={`absolute inset-0 z-0 h-full w-full scale-[1.06] object-cover object-center transition-opacity duration-700 ${
          videoPlaying ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <video
        ref={videoRef}
        src={heroVideo1}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className={`absolute inset-0 z-10 h-full w-full scale-[1.06] object-cover object-center transition-opacity duration-700 ${
          videoPlaying ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 36%, rgba(0, 0, 0, 0.08) 62%, rgba(0, 0, 0, 0.18) 82%, rgba(0, 0, 0, 0.3) 100%)',
        }}
      />
      <div aria-hidden="true" className="hero-top-vignette absolute inset-0 z-[24] pointer-events-none" />
      <div aria-hidden="true" className="hero-fog pointer-events-none absolute inset-0 z-[25]" />
      <img
        ref={logoRef}
        src={logo}
        alt="Masha Catering & Events"
        className={`pointer-events-none absolute left-1/2 top-1/2 z-30 w-[82vw] max-w-[550px] -translate-x-1/2 -translate-y-1/2 hero-logo-entrance ${logoTransitionStarted ? 'invisible' : ''}`}
      />
    </section>
  )
}
