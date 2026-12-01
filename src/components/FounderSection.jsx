import founderPortrait from '../assets/founder-portrait.webp'
import './FounderSection.css'

export default function FounderSection({ content = {} }) {
  const scrollToPassion = (event) => {
    event.preventDefault()
    document.getElementById('about-passion-section').scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section className="founder-section" aria-labelledby="founder-heading">
      <div className="founder-layout">
        <div className="founder-copy">
          <div className="founder-label-row">
            <p className="founder-label">OUR FOUNDER</p>
            <span aria-hidden="true" />
          </div>
          <div className="founder-heading-wrap">
            <h1 className="founder-heading" id="founder-heading">
              <span className="founder-name-row">
                <strong className="founder-name">M. Fayaz</strong>
                <span className="founder-credentials">M.Com., M.Phil.</span>
              </span>
              <span className="founder-designation">
                <span>Founder &amp; Creative Head</span>
                <span>
                  of Masha Catering &amp; Events<span className="founder-period">.</span>
                </span>
              </span>
            </h1>
          </div>
          <a className="founder-story-link" href="#about-passion-section" onClick={scrollToPassion}>
            Know Our Story <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="founder-image-area">
          <div className="founder-portrait-circle" aria-hidden="true" />
          <svg
            className="founder-portrait-arc"
            viewBox="0 0 472 500"
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M20 262A220 220 0 1 1 329 499" />
          </svg>
          <div className="founder-portrait-clip">
            <img
              className="founder-approved-image"
              src={founderPortrait}
              alt={content['about.founder.heading.imageAlt'] || 'M. Fayaz, Founder & Creative Head of Masha Catering & Events'}
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>

      <svg
        className="founder-bottom-wave"
        viewBox="0 0 1600 70"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M0 42C180 4 290 68 472 44s280-48 434-13 290 39 424 5 187-31 270-7" />
      </svg>
    </section>
  )
}
