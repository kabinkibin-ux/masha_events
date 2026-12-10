import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import paneerTikka from '../assets/menu-paneer-tikka.png'
import MenuHero from './MenuHero.jsx'
import PackagesPage from './PackagesPage.jsx'
import CustomizationPage from './CustomizationPage.jsx'
import './MenuPage.css'

export default function MenuPage() {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash && !['#packages', '#package-plans', '#customization'].includes(hash)) return
    const frame = window.requestAnimationFrame(() => {
      if (!hash) {
        window.scrollTo({ top: 0, behavior: 'instant' })
        return
      }
      const section = document.getElementById(hash.slice(1))
      if (!section) return
      section.focus({ preventScroll: true })
      section.scrollIntoView({ behavior: 'instant' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [hash, key])

  return (
    <div className="menu-page">
      <MenuHero />

      <PackagesPage />
      <CustomizationPage />

      <section className="menu-event-cta" aria-labelledby="menu-event-cta-title">
        <div className="menu-event-cta-inner">
          <div className="menu-event-cta-image">
            <img
              src={paneerTikka}
              alt="Paneer tikka skewers with herbs on a wooden platter"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="menu-event-cta-copy">
            <h2 id="menu-event-cta-title">Tailored for Your Event</h2>
            <p>
              From intimate gatherings to grand celebrations, we create custom menus to suit your
              taste and theme.
            </p>
            <Link className="menu-event-cta-button" to="#customization">
              Plan Your Menu <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
