import { Link } from 'react-router-dom'
import './HomeStorySection.css'

const storyParagraphs = [
  'At Masha Catering & Events, our story is built around a simple passion: bringing people together through exceptional food and heartfelt hospitality.',
  'What began with a love for creating memorable dining experiences continues to inspire the care we put into every celebration. From intimate family gatherings to grand weddings and corporate events, we focus on thoughtful preparation, quality ingredients and attentive service.',
  'For us, catering is more than serving food. It’s about creating moments people will remember.',
]

export default function HomeStorySection() {
  return (
    <section className="home-story-section" id="home-story-section" aria-labelledby="home-story-heading">
      <div className="home-story-content">
        <div className="home-story-image" role="group" aria-label="Our story food photography">
          <svg
            className="home-story-orbit"
            viewBox="0 0 360 360"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <path
                id="home-story-orbit-path"
                d="M 180,34 A 146,146 0 0 0 180,326 A 146,146 0 0 0 180,34"
              />
            </defs>
            <text>
              <textPath href="#home-story-orbit-path" textLength="905" lengthAdjust="spacing">
                HOSPITALITY <tspan className="home-story-orbit-separator">•</tspan> FOOD{' '}
                <tspan className="home-story-orbit-separator">•</tspan> CELEBRATIONS{' '}
                <tspan className="home-story-orbit-separator">•</tspan> HOSPITALITY{' '}
                <tspan className="home-story-orbit-separator">•</tspan> FOOD{' '}
                <tspan className="home-story-orbit-separator">•</tspan> CELEBRATIONS{' '}
                <tspan className="home-story-orbit-separator">•</tspan>
              </textPath>
            </text>
          </svg>
          <figure className="home-story-photo home-story-photo--chef">
            <img
              src="/images/our-story/chef-garnishing.webp"
              alt="A chef garnishing an elegantly plated dish"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <figure className="home-story-photo home-story-photo--pasta">
            <img
              src="/images/our-story/pasta-lifting.webp"
              alt="Pasta being lifted with a fork above a plate"
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>

        <div className="home-story-copy">
          <p className="home-story-label">OUR STORY</p>
          <h2 id="home-story-heading">
            <span>Catering Crafted for</span>
            <span>Every Occasion</span>
          </h2>
          {storyParagraphs.map((paragraph) => (
            <p className="home-story-paragraph" key={paragraph}>
              {paragraph}
            </p>
          ))}
          <Link className="home-story-link" to="/about">
            ABOUT US
          </Link>
        </div>
      </div>
    </section>
  )
}
