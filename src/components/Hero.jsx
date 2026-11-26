import { useEffect, useRef, useState } from 'react'
import heroVideo1 from '../assets/videos/hero-video-1.mp4'
import logo from '../assets/masha-logo.png'

export default function Hero({ logoRef, logoTransitionStarted }) {
  const videoRef = useRef(null)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const activeVideo = heroVideo1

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
    <section data-home-hero className="relative isolate h-[100dvh] min-h-[100vh] overflow-hidden bg-[#000000]">
      <video
        src={activeVideo}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className={`absolute inset-0 z-0 h-full w-full scale-[1.06] object-cover object-center blur-md transition-opacity duration-1000 ${
          videoPlaying ? 'opacity-40' : 'opacity-0'
        }`}
      />
      <video
        ref={videoRef}
        src={activeVideo}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className={`absolute inset-0 z-10 h-full w-full scale-[1.06] object-cover object-center transition-opacity duration-1000 ${
          videoPlaying ? 'opacity-90' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 32%, rgba(0, 0, 0, 0.16) 62%, rgba(0, 0, 0, 0.32) 82%, rgba(0, 0, 0, 0.48) 100%)',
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
