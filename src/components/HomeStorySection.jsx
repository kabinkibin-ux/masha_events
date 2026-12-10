import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-600.css'
import './HomeStorySection.css'

export default function HomeStorySection() {
  const circleId = useId()
  const [flipped, setFlipped] = useState(false)
  const rotor = useRef(null)
  const flipping = useRef(false)

  useLayoutEffect(() => {
    if (!flipping.current) return

    const transitions = rotor.current.getAnimations()
    if (!transitions.length) {
      flipping.current = false
      return
    }

    let active = true
    Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
      if (active) flipping.current = false
    })
    return () => { active = false }
  }, [flipped])

  function flipPhoto() {
    if (flipping.current) return
    flipping.current = true
    setFlipped((current) => !current)
  }

  return (
    <section className="home-story-section" id="home-story-section" aria-labelledby="home-story-heading">
      <svg className="home-story-curve" viewBox="0 0 1756 895" preserveAspectRatio="none" aria-hidden="true">
        <path d="M340 581C660 827 1032 686 1435 300C1552 204 1643 111 1676 40C1674 357 1448 632 1125 761C796 895 549 829 340 581Z" />
      </svg>

      <div className="home-story-content">
        <div className="home-story-copy">
          <p className="home-story-label">Our Story</p>
          <h2 id="home-story-heading">Crafted with Care</h2>
          <p className="home-story-description">
            Exceptional food, heartfelt hospitality and memorable celebrations for every occasion.
          </p>
          <Link className="home-story-link" to="/about">About Us <ArrowRight aria-hidden="true" /></Link>
        </div>

        <div className="home-story-composition">
          <svg className="home-story-circle" viewBox="0 0 420 420" aria-hidden="true">
            <defs>
              <path id={circleId} d="M210 15a195 195 0 1 0 0 390a195 195 0 1 0 0-390" />
            </defs>
            <text>
              <textPath href={`#${circleId}`} startOffset="7.2%" xmlSpace="preserve">
                {'EVENTS  '}
                <tspan className="home-story-dot">•</tspan>
                {'  CELEBRATIONS  '}
                <tspan className="home-story-dot">•</tspan>
                {'  HOSPITALITY  '}
                <tspan className="home-story-dot">•</tspan>
                {'  FOOD'}
              </textPath>
            </text>
          </svg>

          <img className="home-story-chef" src="/images/our-story/chef-garnishing.webp"
            alt="Chef garnishing a plated dish" width="900" height="1200" loading="lazy" decoding="async" />

          <button className="home-story-flip" type="button" aria-label="Show chicken biryani"
            aria-pressed={flipped} onClick={flipPhoto}>
            <span className="home-story-rotor" ref={rotor} data-flipped={flipped}>
              <span className="home-story-face" aria-hidden={flipped}>
                <img src="/images/our-story/pasta-lifting.webp" alt="Pasta lifted from a plated serving"
                  width="900" height="1200" loading="eager" decoding="async" />
              </span>
              <span className="home-story-face home-story-face-back" aria-hidden={!flipped}>
                <img src="/images/menu-plates/biryani.png" alt="Chicken biryani with a boiled egg"
                  width="512" height="512" loading="eager" decoding="async" />
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
