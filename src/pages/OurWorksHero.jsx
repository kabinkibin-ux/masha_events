import { useLayoutEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { gsap } from 'gsap'
import catering from '../assets/chef-plating.webp'
import housewarming from '../assets/services-hero/photos/housewarming.webp'
import babyShower from '../assets/services-hero/photos/baby-shower.webp'
import wedding from '../assets/services-hero/photos/wedding.webp'
import engagement from '../assets/services-hero/photos/engagement.webp'
import birthday from '../assets/services-hero/photos/birthday.webp'
import corporate from '../assets/services-hero/photos/corporate.webp'
import './OurWorksHero.css'

const photos = [
  ['Catering', catering],
  ['Housewarming', housewarming],
  ['Baby shower', babyShower],
  ['Wedding', wedding],
  ['Engagement', engagement],
  ['Birthday', birthday],
  ['Corporate event', corporate],
]

export default function OurWorksHero() {
  const hero = useRef(null)

  useLayoutEffect(() => {
    const root = hero.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compact = window.matchMedia('(max-width: 640px)')
    let context
    let timeout

    const setup = () => {
      context?.revert()
      context = null
      window.clearTimeout(timeout)
      root.removeAttribute('data-intro-complete')
      if (reducedMotion.matches) {
        root.setAttribute('data-intro-complete', '')
        return
      }

      const rail = root.querySelector('.works-hero-photos')
      const heading = [...root.querySelectorAll('[data-hero-title]')]
      const closing = [...root.querySelectorAll('[data-hero-closing]')]
      const visible = [...rail.children].filter((card) => card.offsetWidth > 0)
      const motion = (card) => card.firstElementChild
      const center = motion(visible.find((card) => Number(card.dataset.slot) === 0))
      const sides = visible
        .filter((card) => Number(card.dataset.slot) !== 0)
        .sort((a, b) => Math.abs(Number(a.dataset.slot)) - Math.abs(Number(b.dataset.slot)))
      let timeline

      context = gsap.context(() => {
        gsap.set(heading, { opacity: 0, y: 16 })
        gsap.set(closing, { autoAlpha: 0, y: 10 })
        gsap.set(visible.map(motion), { opacity: 0 })
        timeline = gsap.timeline({
          paused: true,
          defaults: { ease: 'power3.out' },
          onComplete: () => root.setAttribute('data-intro-complete', ''),
        })
        timeline
          .to(heading, { opacity: 1, y: 0, duration: 0.28, stagger: 0.06, clearProps: 'opacity,transform' }, 0)
          .fromTo(center, { y: compact.matches ? 46 : 78, rotation: -18, scale: 0.92 },
            { opacity: 1, y: 0, rotation: 0, scale: 1, duration: 0.44, clearProps: 'opacity,transform' }, 0.4)
        sides.forEach((card, index) => {
          timeline.fromTo(motion(card), {
            x: () => rail.clientWidth / 2 - card.offsetLeft,
            y: () => -parseFloat(getComputedStyle(card).getPropertyValue('--card-drop')),
            rotation: -Number(card.dataset.slot) * 4,
            scale: 0.9,
          }, {
            opacity: 1, x: 0, y: 0, rotation: 0, scale: 1,
            duration: 0.56, clearProps: 'opacity,transform',
          }, 0.8 + index * 0.06)
        })
        timeline.to(closing, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.12, clearProps: 'opacity,visibility,transform' }, 1.6)
      }, root)

      const start = () => {
        window.clearTimeout(timeout)
        if (timeline.paused() && root.isConnected) timeline.play()
      }
      const currentContext = context
      timeout = window.setTimeout(start, 1000)
      Promise.allSettled(visible.map((card) => card.querySelector('img').decode())).then(() => {
        if (context === currentContext) start()
      })
    }

    setup()
    reducedMotion.addEventListener('change', setup)
    compact.addEventListener('change', setup)
    return () => {
      context?.revert()
      context = null
      window.clearTimeout(timeout)
      reducedMotion.removeEventListener('change', setup)
      compact.removeEventListener('change', setup)
    }
  }, [])

  const scrollToWorks = (event) => {
    const gallery = document.getElementById('events-page-gallery-heading')?.closest('section')
    const target = gallery || document.getElementById('our-works-categories')
    if (!target) return
    event.preventDefault()
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom || 0
    const top = window.scrollY + target.getBoundingClientRect().top - headerBottom - 12
    window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return (
    <section ref={hero} className="works-hero" aria-labelledby="events-hero-heading">
      <p className="works-hero-eyebrow" data-hero-title>Our Works</p>
      <h1 id="events-hero-heading">
        <span data-hero-title>Every Celebration,</span>{' '}
        <em data-hero-title>A Beautiful Memory.</em>
      </h1>
      <div className="works-hero-photos">
        {photos.map(([label, image], index) => {
          const slot = index - 3
          return (
            <div key={label} className="works-hero-card" data-slot={slot} style={{
              '--slot': slot,
              '--distance': Math.abs(slot),
              '--card-drop': `${3 * slot ** 2}px`,
              '--angle': `${slot * 4}deg`,
            }}>
              <div className="works-hero-motion">
                <img src={image} alt={label} fetchPriority={slot === 0 ? 'high' : 'auto'} decoding="async" />
              </div>
            </div>
          )
        })}
      </div>
      <a className="works-hero-button" href="#events-page-gallery-heading" onClick={scrollToWorks} data-hero-closing>
        Explore Our Works <ArrowRight size={18} aria-hidden="true" />
      </a>
    </section>
  )
}
