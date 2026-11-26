import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import chefSilhouette from '../assets/chef-silhouette.png'
import { usePublicContent } from '../services/publicData.js'
import CateringShowcase from './CateringShowcase.jsx'
import ServicesOverview from './ServicesOverview.jsx'

const welcomeContentDefaults = {
  'home.hero.eyebrow': 'Welcome to',
  'home.hero.heading': 'MASHA',
}

export default function WelcomeSection() {
  const content = usePublicContent(welcomeContentDefaults)
  const headingRef = useRef(null)
  const [headingVisible, setHeadingVisible] = useState(false)

  useEffect(() => {
    const heading = headingRef.current
    if (!heading) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setHeadingVisible(true)
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHeadingVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.1 })

    observer.observe(heading)
    return () => observer.disconnect()
  }, [])

  return (
    <>
    <section id="welcome-section" className="scroll-mt-[100px] bg-cream">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-16 lg:pt-12">
        <div className="grid items-end gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <header
            ref={headingRef}
            className={`welcome-heading-reveal text-left ${headingVisible ? 'is-visible' : ''}`}
          >
            <p className="font-sans text-[24px] font-semibold leading-tight text-[#005B50] sm:text-[28px] lg:text-[32px]">
              {content['home.hero.eyebrow']}
            </p>
            <h2 className="mt-4 font-sans text-[56px] font-extrabold uppercase leading-none tracking-[-2px] text-[#005B50] sm:mt-6 sm:text-[82px] sm:tracking-[-3px] md:text-[92px] lg:mt-8 lg:text-[108px] lg:tracking-[-4px]">
              {content['home.hero.heading']}
            </h2>
            <p className="mt-3 font-sans text-[18px] font-semibold uppercase leading-tight tracking-[2px] text-[#B98524] sm:mt-4 sm:text-[24px] sm:tracking-[3px] md:text-[25px] lg:text-[27px] lg:tracking-[4px]">
              CATERING &amp; EVENTS
            </p>
            <Link
              to="/about"
              className="group mt-8 inline-flex items-center gap-2 font-sans text-[17px] font-semibold text-[#005B50] sm:mt-10 lg:mt-12"
            >
              <span>Explore More</span>
              <span
                aria-hidden="true"
                className="text-[18px] font-semibold leading-none text-[#C99A30] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              >
                ↗
              </span>
            </Link>
          </header>

          <div className="flex justify-center lg:justify-end">
            <img
              src={chefSilhouette}
              alt="Chef silhouette holding a serving tray inside a circular emblem"
              className="h-auto w-full max-w-[280px] object-contain sm:max-w-[320px] lg:max-w-[360px] lg:translate-y-[5px]"
            />
          </div>
        </div>
      </div>
    </section>

    <CateringShowcase />

    <section className="bg-cream">
      <div className="mx-auto max-w-7xl px-5 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-16">
        <ServicesOverview />
      </div>
    </section>
    </>
  )
}
