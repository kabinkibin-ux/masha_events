import { ArrowRight } from 'lucide-react'
import TiltedCard from '../components/TiltedCard'
import outdoorEventImg from '../assets/gallery/garden-catering-setup.webp'
import weddingCoupleImg from '../assets/services-hero/photos/wedding.webp'
import stageDecorImg from '../assets/gallery/wedding-stage.jpg'
import cateringBuffetImg from '../assets/gallery/buffet.jpg'
import './ServicesHero.css'

const categories = [
  ['wedding-events', 'Weddings', 'wedding'],
  ['engagement', 'Engagements', 'engagement'],
  ['birthday-party', 'Birthday', 'birthday'],
  ['baby-shower', 'Baby Shower', 'babyshower'],
  ['housewarming', 'House Warming', 'housewarming'],
  ['corporate-events', 'Corporate Events', 'corporate'],
]

const categoryKey = (value) => String(value || '').toLowerCase().replace(/[^a-z]/g, '')

export function serviceHeroAnchor({ slug, title }) {
  const keys = [categoryKey(slug), categoryKey(title)]
  const match = categories.find(([id, label, keyword]) => keys.some((key) => (
    key === categoryKey(id) || key === categoryKey(label) || key.startsWith(keyword)
  )))
  return match ? `service-${match[0]}` : undefined
}

function scrollToSection(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = document.getElementById(event.currentTarget.hash.slice(1))
  if (!target) return
  event.preventDefault()
  const header = document.querySelector('header')?.getBoundingClientRect().bottom || 0
  window.scrollTo({
    top: window.scrollY + target.getBoundingClientRect().top - header - 16,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

export default function ServicesHero({ serviceRows }) {
  const anchors = new Set(serviceRows.map(serviceHeroAnchor))

  return (
    <section className="services-hero" aria-labelledby="services-hero-heading">
      <div className="services-hero-container">
        <div className="services-hero-main">
          <div className="services-hero-copy">
            <div className="services-hero-eyebrow">OUR SERVICES</div>
            <h1 id="services-hero-heading" className="services-hero-heading">
              <span>Curated Catering &amp;</span>
              <span>Event Experiences</span>
            </h1>
            <a className="services-hero-explore" href="#services-intro-title" onClick={scrollToSection}>
              Explore Services <ArrowRight size={20} aria-hidden="true" />
            </a>
          </div>

          <div className="services-hero-visual">
            <TiltedCard
              containerWidth="100%"
              containerHeight="clamp(280px, 34vw, 540px)"
              imageWidth="100%"
              imageHeight="100%"
              rotateAmplitude={12}
              scaleOnHover={1.03}
              perspective={1200}
              smoothness={0.7}
              parallax={0.5}
              glare={0}
              shadow={0}
              radius={0}
              showTooltip={false}
              flipOnClick={false}
              floating={false}
              gyroscope={false}
              trackWindow={false}
              intro={false}
            >
              <div className="services-hero-collage">
                <div className="services-hero-photo services-hero-photo--outdoor">
                  <img
                    src={outdoorEventImg}
                    alt="Outdoor evening event dining arrangement with warm string lights"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <div className="services-hero-photo services-hero-photo--wedding">
                  <img
                    src={weddingCoupleImg}
                    alt="Joyful wedding couple celebrating under floral decor"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <div className="services-hero-photo services-hero-photo--decor">
                  <img
                    src={stageDecorImg}
                    alt="Elegant floral stage decoration with warm lighting"
                    loading="eager"
                    decoding="async"
                  />
                </div>
                <div className="services-hero-photo services-hero-photo--catering">
                  <img
                    src={cateringBuffetImg}
                    alt="Curated catering buffet dishes arranged for service"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </div>
            </TiltedCard>
          </div>
        </div>

        <nav className="services-hero-navigation" aria-label="Jump to a service">
          <ul>
            {categories.map(([id, title]) => {
              const anchor = `service-${id}`
              return (
                <li key={id}>
                  <a href={anchors.has(anchor) ? `#${anchor}` : '#services-intro-title'} onClick={scrollToSection}>
                    {title}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </section>
  )
}
