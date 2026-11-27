import founderPortrait from '../assets/founder-portrait.png'
import './FounderSection.css'

export default function FounderSection({ content = {} }) {
  const headingLines = (content['about.founder.heading'] || 'The Vision\nBehind Masha.')
    .split(/\r?\n/)
  const headingSecondLine = headingLines.slice(1).join(' ')
  const finalWordStart = headingSecondLine.lastIndexOf(' ')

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
            <h2 className="founder-heading" id="founder-heading">
              <span>{headingLines[0] || 'The Vision'}</span>
              <span>
                {finalWordStart > 0 ? headingSecondLine.slice(0, finalWordStart) : ''}
                {finalWordStart > 0 ? ' ' : ''}
                <em>{finalWordStart > 0 ? headingSecondLine.slice(finalWordStart + 1) : headingSecondLine}</em>
              </span>
            </h2>
          </div>
          <p className="founder-description">
            {content['about.founder.description'] || 'A passion for food, a commitment to quality and a vision to create memorable celebrations led to the birth of Masha Catering & Events.'}
          </p>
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
          <img
            className="founder-approved-image"
            src={founderPortrait}
            alt={content['about.founder.heading.imageAlt'] || 'Founder of Masha Catering & Events'}
            loading="lazy"
            decoding="async"
          />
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
