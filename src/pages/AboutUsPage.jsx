import { Link } from 'react-router-dom'
import buffet from '../assets/gallery/buffet.jpg'
import chefHeroImage from '../assets/about-hero-chef.png'
import servingPlate from '../assets/gallery/pexels-ann-hannes-45017-36318467.jpg'
import weddingDining from '../assets/gallery/gallery-left-landscape.png'
import privateDining from '../assets/gallery/pexels-jackie-jabson-4621053-5894767.jpg'
import chefPortrait from '../assets/contact-portrait.png'
import FounderSection from '../components/FounderSection.jsx'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './AboutUsPage.css'

const aboutContentDefaults = {
  'about.story.heading': 'Catering Crafted for Every Occasion',
  'about.story.paragraphs': [
    'At Masha Catering & Events, our story is built around a simple passion: bringing people together through exceptional food and heartfelt hospitality.',
    'What began with a love for creating memorable dining experiences continues to inspire the care we put into every celebration. From intimate family gatherings to grand weddings and corporate events, we focus on thoughtful preparation, quality ingredients and attentive service.',
    'For us, catering is more than serving food. It’s about creating moments people will remember.',
  ].join('\n\n'),
  'about.founder.heading': 'The Vision\nBehind Masha.',
  'about.founder.description': 'A passion for food, a commitment to quality and a vision to create memorable celebrations led to the birth of Masha Catering & Events.',
  'about.passion.heading': 'A World of Flavors, Crafted with Care.',
  'about.passion.description': 'Every memorable celebration begins with exceptional food. At Masha Catering & Events, we combine thoughtful preparation, creative presentation and attentive service to create dining experiences that bring people together.',
}

export default function AboutUsPage() {
  const content = usePublicContent(aboutContentDefaults)
  const storyParagraphs = content['about.story.paragraphs'].split(/\n{2,}/).filter(Boolean)

  return (
    <div className="about-page">
      <section className="about-hero" aria-labelledby="about-hero-heading">
        <svg
          className="about-hero-wave about-hero-wave--lower"
          viewBox="0 0 800 90"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="about-hero-wave-main"
            d="M0 40C85 12 169 0 260 0c87 0 137 65 241 65 83 0 141-59 219-65 36-2 60 8 80 20"
          />
          <path
            className="about-hero-wave-secondary"
            d="M0 48C85 20 169 8 260 8c87 0 137 65 241 65 83 0 141-59 219-65 36-2 60 8 80 20"
          />
        </svg>
        <div className="about-hero-copy">
          <p className="about-hero-label">ABOUT US</p>
          <h1 className="about-hero-heading" id="about-hero-heading">
            <span>Our Story of</span>
            <em>Culinary Excellence.</em>
          </h1>
          <span className="about-hero-divider" aria-hidden="true" />
        </div>
        <div className="about-hero-visual" aria-hidden="true">
          <img src={chefHeroImage} alt="" loading="eager" />
        </div>
      </section>

      <section className="about-feature" aria-labelledby="about-feature-heading">
        <figure className="about-feature-image">
          <img
            src={resolveMediaUrl(content['about.story.heading.image'] || servingPlate)}
            alt={content['about.story.heading.imageAlt'] || 'A caterer presenting a plated dish at an event'}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="about-feature-copy">
          <p className="about-section-label">OUR STORY</p>
          <h2 id="about-feature-heading">{content['about.story.heading']}</h2>
          {storyParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <Link className="about-body-cta" to="/menu">
            VIEW MENU
          </Link>
        </div>
      </section>

      <FounderSection content={content} />

      <section
        className="about-passion"
        id="about-passion-section"
        aria-labelledby="about-passion-heading"
        style={{ scrollMarginTop: '100px' }}
      >
        <figure className="about-passion-image">
          <img
            src={resolveMediaUrl(content['about.passion.heading.image'] || chefPortrait)}
            alt={content['about.passion.heading.imageAlt'] || 'Masha chef preparing fresh ingredients'}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="about-passion-copy">
          <p className="about-section-label">OUR PASSION</p>
          <h2 id="about-passion-heading">{content['about.passion.heading']}</h2>
          <p>{content['about.passion.description']}</p>
          <Link to="/menu">EXPLORE OUR MENU</Link>
        </div>
      </section>

      <section className="about-services" aria-labelledby="about-services-heading">
        <header className="about-services-heading">
          <p className="about-section-label">OUR SERVICES</p>
          <h2 id="about-services-heading">Experiences We Create</h2>
        </header>
        <div className="about-service-grid">
          <article className="about-service">
            <figure className="about-service-image">
              <img
                src={weddingDining}
                alt="An elegant wedding reception dining setup"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <h3>Wedding &amp; Celebrations</h3>
            <p>Thoughtfully curated catering for weddings and life&apos;s most memorable celebrations.</p>
            <Link to="/services">LEARN MORE</Link>
          </article>
          <article className="about-service">
            <figure className="about-service-image">
              <img
                src={privateDining}
                alt="A selection of dishes arranged for private dining"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <h3>Private Dining</h3>
            <p>Personalized menus and elegant food experiences for intimate gatherings.</p>
            <Link to="/services">LEARN MORE</Link>
          </article>
          <article className="about-service">
            <figure className="about-service-image">
              <img
                src={buffet}
                alt="A buffet arranged for a catered event"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <h3>Corporate Catering</h3>
            <p>Professional catering arrangements for meetings, company events and formal occasions.</p>
            <Link to="/services">LEARN MORE</Link>
          </article>
        </div>
      </section>
    </div>
  )
}
