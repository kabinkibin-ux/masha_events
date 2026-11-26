import Hero from '../components/Hero.jsx'
import AboutMashaSection from '../components/AboutMashaSection.jsx'
import OurGallerySection from '../components/OurGallerySection.jsx'
import DiscoverMenuSection from '../components/DiscoverMenuSection.jsx'
import EventsWeCaterSection from '../components/EventsWeCaterSection.jsx'
import TestimonialsSection from '../components/TestimonialsSection.jsx'
import VideoTestimonialsSection from '../components/VideoTestimonialsSection.jsx'
import ContactPreviewSection from '../components/ContactPreviewSection.jsx'

export default function HomePage({ heroLogoRef, logoTransitionStarted }) {
  return (
    <>
      <Hero logoRef={heroLogoRef} logoTransitionStarted={logoTransitionStarted} />
      <AboutMashaSection />
      <OurGallerySection />
      <DiscoverMenuSection />
      <EventsWeCaterSection />
      <TestimonialsSection />
      <VideoTestimonialsSection />
      <ContactPreviewSection />
    </>
  )
}
