import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import './MenuHero.css'

const dishes = [
  ['Chicken', 'Biryani', 'Fragrant basmati rice layered with tender, warmly spiced chicken.', '/images/menu-plates/biryani.png'],
  ['Veg', 'Biryani', 'Fragrant basmati rice layered with seasonal vegetables and warming spices.', '/images/menu-plates/veg-biryani.webp'],
  ['Tandoori', 'Chicken', 'Spice-marinated chicken grilled for a smoky tandoor flavour.', '/images/menu-plates/chicken.png'],
  ['Grilled', 'Prawns', 'Succulent prawns grilled with aromatic coastal spices.', '/images/menu-plates/seafood.png'],
].map(([firstLine, secondLine, heroDescription, image]) => ({
  name: `${firstLine} ${secondLine}`,
  firstLine,
  secondLine,
  heroDescription,
  image,
}))

const motionPreference = '(prefers-reduced-motion: reduce)'
const autoplayDelay = 2000
const transitionDuration = 940

function platePath({ outgoing, direction, horizontal, vertical }) {
  const frames = []
  // Sample the quadratic curve so the plate follows an arc between start and finish.
  for (let frame = 0; frame <= 16; frame += 1) {
    const progress = frame / 16
    const distance = outgoing ? progress : 1 - progress
    const x = horizontal * distance * direction * (outgoing ? 1 : -1)
    const y = vertical * (distance ** 2 - 1.8 * distance) * (outgoing ? -0.52 : 1)
    const angle = 9 * distance * direction * (outgoing ? 1 : -1)
    const scale = 1 - 0.23 * distance
    const opacity = outgoing
      ? Math.min(1, (1 - progress) / 0.16)
      : Math.min(1, progress / 0.16)
    frames.push({
      offset: progress,
      transform: `translate(${x}%, ${y}%) rotate(${angle}deg) scale(${scale})`,
      opacity,
    })
  }
  return frames
}

function selectSlide(slide, { index, step }) {
  const target = slide.pending?.index ?? slide.index
  const next = index ?? (target + step + dishes.length) % dishes.length
  const direction = step ?? Math.sign(next - target)

  if (slide.previous !== null) {
    return { ...slide, pending: next === slide.index ? null : { index: next, direction } }
  }
  return next === slide.index
    ? slide
    : { index: next, previous: slide.index, direction, pending: null }
}

function DishName({ dish, outgoing = false }) {
  const Heading = outgoing ? 'div' : 'h1'
  return (
    <Heading
      id={outgoing ? undefined : 'menu-hero-heading'}
      className="menu-hero-name"
      data-menu-heading={outgoing ? 'outgoing' : 'incoming'}
      aria-hidden={outgoing || undefined}
    >
      <span className="menu-hero-line"><span>{dish.firstLine}</span></span>{' '}
      <span className="menu-hero-line"><em>{dish.secondLine}</em></span>
    </Heading>
  )
}

function DishPlate({ dish, position }) {
  return (
    <div className="menu-hero-plate" data-menu-plate={position} aria-hidden="true">
      <img src={dish.image} alt="" width="512" height="512" />
    </div>
  )
}

export default function MenuHero() {
  const [slide, setSlide] = useState({ index: 0, previous: null, direction: 1, pending: null })
  const [ready, setReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia(motionPreference).matches)
  const [autoplayReset, setAutoplayReset] = useState(0)
  const hero = useRef(null)
  const track = useRef(null)
  const swipeStart = useRef(null)
  const { index, previous, direction } = slide
  const canAutoplay = !reducedMotion && ready

  useEffect(() => {
    let mounted = true
    const preference = window.matchMedia(motionPreference)
    const syncMotion = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', syncMotion)
    const images = dishes.map((dish) => {
      const image = new Image()
      image.src = dish.image
      return image.decode()
    })
    Promise.allSettled(images).then(() => {
      if (mounted) setReady(true)
    })
    return () => {
      mounted = false
      preference.removeEventListener('change', syncMotion)
    }
  }, [])

  useEffect(() => {
    if (!canAutoplay) return
    let timer
    const syncAutoplay = () => {
      window.clearInterval(timer)
      if (!document.hidden) {
        timer = window.setInterval(() => {
          setSlide((current) => (
            current.previous === null
              ? selectSlide(current, { step: 1 })
              : current
          ))
        }, autoplayDelay)
      }
    }
    syncAutoplay()
    document.addEventListener('visibilitychange', syncAutoplay)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', syncAutoplay)
    }
  }, [canAutoplay, autoplayReset])

  useLayoutEffect(() => {
    if (previous === null) return
    const finish = () => setSlide((current) => {
      if (current.pending) {
        return {
          index: current.pending.index,
          previous: current.index,
          direction: current.pending.direction,
          pending: null,
        }
      }
      return { ...current, previous: null }
    })

    const root = hero.current
    if (reducedMotion || typeof root.animate !== 'function') {
      finish()
      return
    }

    const mobile = window.matchMedia('(max-width: 680px)').matches
    const maxTravel = mobile ? 20 : root.clientWidth < 1024 ? 31 : 36
    const vertical = mobile ? 13 : 17
    const handoff = mobile ? 500 : 465
    const heroBounds = root.getBoundingClientRect()
    const stageBounds = root.querySelector('.menu-hero-stage').getBoundingClientRect()
    const animations = []

    for (const side of ['outgoing', 'incoming']) {
      const outgoing = side === 'outgoing'
      const movesRight = direction * (outgoing ? 1 : -1) > 0
      const clearance = movesRight ? heroBounds.right - stageBounds.right : stageBounds.left - heroBounds.left
      // The plate shrinks along the arc, which leaves room for additional travel.
      const horizontal = Math.min(maxTravel, (clearance / stageBounds.width) * 100 + 8)
      const plate = root.querySelector(`[data-menu-plate="${side}"]`)
      animations.push(plate.animate(platePath({ outgoing, direction, horizontal, vertical }), {
        delay: outgoing ? 0 : handoff,
        duration: outgoing ? 510 : transitionDuration - handoff,
        easing: outgoing ? 'cubic-bezier(0.48, 0.03, 0.85, 0.65)' : 'cubic-bezier(0.18, 0.35, 0.25, 1)',
        fill: 'both',
      }))

      const lines = root.querySelectorAll(`[data-menu-heading="${side}"] .menu-hero-line > *`)
      const description = root.querySelector(`[data-menu-description="${side}"] > span`)
      const rest = { transform: 'translateY(0)' }
      const displaced = {
        transform: `translateY(${108 * direction * (outgoing ? -1 : 1)}%)`,
      }
      lines.forEach((line, i) => {
        animations.push(line.animate(outgoing ? [rest, displaced] : [displaced, rest], {
          delay: (outgoing ? 40 : handoff + 12) + i * 38,
          duration: outgoing ? 305 : 378,
          easing: outgoing ? 'cubic-bezier(0.55, 0, 0.8, 0.5)' : 'cubic-bezier(0.18, 0.7, 0.3, 1)',
          fill: 'both',
        }))
      })
      const visible = { ...rest, opacity: 1 }
      const hidden = { transform: `translateY(${35 * direction * (outgoing ? -1 : 1)}%)`, opacity: 0 }
      const descriptionFrames = outgoing ? [visible, hidden] : [hidden, visible]
      animations.push(description.animate(descriptionFrames, animations.at(-1).effect.getTiming()))
    }

    Promise.all(animations.map((animation) => animation.finished)).then(finish, () => {})
    return () => animations.forEach((animation) => animation.cancel())
  }, [index, previous, direction, reducedMotion])

  useLayoutEffect(() => {
    const strip = track.current
    const active = strip.children[index]
    const inset = parseFloat(getComputedStyle(strip).paddingInlineStart)
    const start = active.offsetLeft - inset
    const end = active.offsetLeft + active.offsetWidth + inset
    const left = Math.min(start, Math.max(end - strip.clientWidth, strip.scrollLeft))
    strip.scrollTo({ left, behavior: reducedMotion ? 'instant' : 'smooth' })
  }, [index, reducedMotion])

  const restartAutoplay = () => setAutoplayReset((count) => count + 1)

  const navigate = (selection) => {
    restartAutoplay()
    if (ready) setSlide((current) => selectSlide(current, selection))
  }

  return (
    <section
      ref={hero}
      className="menu-hero"
      aria-label="Featured dishes"
      aria-roledescription="carousel"
    >
      <div className="menu-hero-content">
        <div className="menu-hero-copy" aria-live={canAutoplay ? 'off' : 'polite'} aria-atomic="true">
          <div className="menu-hero-titles">
            {previous !== null && <DishName key={previous} dish={dishes[previous]} outgoing />}
            <DishName key={index} dish={dishes[index]} />
          </div>
          <span className="menu-hero-divider" aria-hidden="true" />
          <div className="menu-hero-descriptions">
            {previous !== null && (
              <p key={previous} data-menu-description="outgoing" aria-hidden="true">
                <span>{dishes[previous].heroDescription}</span>
              </p>
            )}
            <p key={index} data-menu-description="incoming"><span>{dishes[index].heroDescription}</span></p>
          </div>
        </div>
        <div
          className="menu-hero-stage"
          onPointerDown={(event) => {
            if (event.pointerType !== 'touch') return
            restartAutoplay()
            swipeStart.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerUp={(event) => {
            const start = swipeStart.current
            swipeStart.current = null
            if (!start) return
            const travel = event.clientX - start.x
            if (Math.abs(travel) > 35 && Math.abs(travel) > Math.abs(event.clientY - start.y)) {
              navigate({ step: travel < 0 ? 1 : -1 })
            }
          }}
          onPointerCancel={() => { swipeStart.current = null }}
        >
          {previous !== null && (
            <DishPlate key={previous} dish={dishes[previous]} position="outgoing" />
          )}
          <DishPlate key={index} dish={dishes[index]} position="incoming" />
        </div>
      </div>
      <div className="menu-hero-controls">
        <button type="button" className="menu-hero-control" aria-label="Previous dish" onClick={() => navigate({ step: -1 })}>
          <ChevronLeft size={21} aria-hidden="true" />
        </button>
        <div ref={track} className="menu-hero-thumbnails" onPointerDown={restartAutoplay}>
          {dishes.map((dish, dishIndex) => (
            <button
              key={dish.name}
              type="button"
              className="menu-hero-thumbnail"
              aria-label={dish.name}
              aria-pressed={index === dishIndex}
              onClick={() => navigate({ index: dishIndex })}
            >
              <img src={dish.image} alt="" width="512" height="512" />
            </button>
          ))}
        </div>
        <button type="button" className="menu-hero-control" aria-label="Next dish" onClick={() => navigate({ step: 1 })}>
          <ChevronRight size={21} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
