import Hero from '../components/Hero.jsx'
import HomeStorySection from '../components/HomeStorySection.jsx'
import AboutMashaSection from '../components/AboutMashaSection.jsx'
import OurGallerySection from '../components/OurGallerySection.jsx'
import EventsWeCaterSection from '../components/EventsWeCaterSection.jsx'
import TestimonialsSection from '../components/TestimonialsSection.jsx'
import VideoTestimonialsSection from '../components/VideoTestimonialsSection.jsx'
import ContactPreviewSection from '../components/ContactPreviewSection.jsx'

export default function HomePage({ heroLogoRef, logoTransitionStarted }) {
  return (
    <>
      <Hero logoRef={heroLogoRef} logoTransitionStarted={logoTransitionStarted} />
      <HomeStorySection />
      <OurGallerySection />
      <AboutMashaSection />
      <EventsWeCaterSection />
      <TestimonialsSection />
      <VideoTestimonialsSection />
      <ContactPreviewSection />
    </>
  )
}
