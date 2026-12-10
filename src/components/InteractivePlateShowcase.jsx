import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './InteractivePlateShowcase.css'

const plates = [
  { id: 'biryani', name: 'Biryani', src: '/images/menu-plates/biryani.png' },
  { id: 'chicken', name: 'Chicken', src: '/images/menu-plates/chicken.png' },
  { id: 'vegetarian', name: 'Vegetarian', src: '/images/menu-plates/vegetarian.png' },
  { id: 'seafood', name: 'Seafood', src: '/images/menu-plates/seafood.png' },
  { id: 'dessert', name: 'Dessert', src: '/images/menu-plates/dessert.png' },
]

const plateById = new Map(plates.map((plate) => [plate.id, plate]))
const animationDuration = 1050
const easing = 'cubic-bezier(0.45, 0, 0.2, 1)'

function cubicPoint(start, controlOne, controlTwo, end, progress) {
  const inverse = 1 - progress
  const inverseSquared = inverse * inverse
  const progressSquared = progress * progress
  return {
    x: inverseSquared * inverse * start.x
      + 3 * inverseSquared * progress * controlOne.x
      + 3 * inverse * progressSquared * controlTwo.x
      + progressSquared * progress * end.x,
    y: inverseSquared * inverse * start.y
      + 3 * inverseSquared * progress * controlOne.y
      + 3 * inverse * progressSquared * controlTwo.y
      + progressSquared * progress * end.y,
  }
}

function transformAt(x, y, scale) {
  return `translate(calc(-50% + ${x}px), ${y}px) scale(${scale})`
}

export default function InteractivePlateShowcase() {
  const [plateOrder, setPlateOrder] = useState(plates.map(({ id }) => id))
  const [isAnimating, setIsAnimating] = useState(false)
  const plateRefs = useRef(new Map())
  const stageRef = useRef(null)
  const animationsRef = useRef([])
  const animationTokenRef = useRef(0)
  const isAnimatingRef = useRef(false)
  const autoSwitchTimerRef = useRef(null)
  const isSectionVisibleRef = useRef(false)
  const selectPlateRef = useRef(null)

  const cancelAnimations = () => {
    animationTokenRef.current += 1
    animationsRef.current.forEach((animation) => animation.cancel())
    animationsRef.current = []
    isAnimatingRef.current = false
    setIsAnimating(false)
  }

  useLayoutEffect(() => {
    if (animationsRef.current.length === 0) return
    animationsRef.current.forEach((animation) => animation.cancel())
    animationsRef.current = []
    isAnimatingRef.current = false
    setIsAnimating(false)
  }, [plateOrder])

  useEffect(() => {
    const handleResize = () => {
      if (isAnimatingRef.current) cancelAnimations()
    }

    window.addEventListener('resize', handleResize, { passive: true })
    return () => {
      window.removeEventListener('resize', handleResize)
      animationTokenRef.current += 1
      animationsRef.current.forEach((animation) => animation.cancel())
      animationsRef.current = []
      isAnimatingRef.current = false
    }
  }, [])

  const selectPlate = (selectedId, isManual = false) => {
    if (isManual && autoSwitchTimerRef.current !== null) {
      window.clearInterval(autoSwitchTimerRef.current)
      autoSwitchTimerRef.current = window.setInterval(() => {
        if (!isSectionVisibleRef.current || document.visibilityState === 'hidden') return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        selectPlateRef.current?.()
      }, 2000)
    }
    if (isAnimatingRef.current || selectedId === plateOrder[0]) return

    const selectedIndex = plateOrder.indexOf(selectedId)
    const incoming = plateRefs.current.get(selectedId)
    const outgoing = plateRefs.current.get(plateOrder[0])
    const stage = stageRef.current
    if (selectedIndex < 1 || !incoming || !outgoing || !stage) return

    const selectedRect = incoming.getBoundingClientRect()
    const featuredRect = outgoing.getBoundingClientRect()
    const stageRect = stage.getBoundingClientRect()

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlateOrder((currentOrder) => {
        const nextOrder = [...currentOrder]
        ;[nextOrder[0], nextOrder[selectedIndex]] = [nextOrder[selectedIndex], nextOrder[0]]
        return nextOrder
      })
      return
    }

    if (typeof incoming.animate !== 'function' || typeof outgoing.animate !== 'function') {
      setPlateOrder((currentOrder) => {
        const nextOrder = [...currentOrder]
        ;[nextOrder[0], nextOrder[selectedIndex]] = [nextOrder[selectedIndex], nextOrder[0]]
        return nextOrder
      })
      return
    }

    const center = (rect) => ({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
    const start = center(featuredRect)
    const end = center(selectedRect)
    const incomingStart = center(selectedRect)
    const incomingEnd = center(featuredRect)
    const dx = end.x - start.x
    const dy = end.y - start.y
    const distance = Math.hypot(dx, dy) || 1
    const direction = dx < 0 ? 1 : -1
    const orbit = Math.min(stageRect.width * 0.9, 560)
    const controlOffset = {
      x: direction * Math.abs(dy) / distance,
      y: Math.abs(dx) / distance,
    }
    const controlOne = {
      x: start.x + controlOffset.x * orbit,
      y: start.y + controlOffset.y * orbit,
    }
    const controlTwo = {
      x: end.x + controlOffset.x * orbit,
      y: end.y + controlOffset.y * orbit,
    }
    const scaleUp = featuredRect.width / selectedRect.width
    const scaleDown = selectedRect.width / featuredRect.width
    const progressPoints = [0, 0.2, 0.4, 0.6, 0.8, 1]
    const outgoingKeyframes = progressPoints.map((progress) => {
      const point = cubicPoint(start, controlOne, controlTwo, end, progress)
      const scale = 1 + (scaleDown - 1) * progress
      return {
        offset: progress,
        transform: transformAt(point.x - start.x, point.y - start.y, scale),
      }
    })

    isAnimatingRef.current = true
    setIsAnimating(true)
    const token = animationTokenRef.current + 1
    animationTokenRef.current = token
    let completedAnimations = 0
    const finishSwap = () => {
      if (token !== animationTokenRef.current) return
      completedAnimations += 1
      if (completedAnimations !== 2) return

      setPlateOrder((currentOrder) => {
        const nextOrder = [...currentOrder]
        ;[nextOrder[0], nextOrder[selectedIndex]] = [nextOrder[selectedIndex], nextOrder[0]]
        return nextOrder
      })
    }

    const incomingAnimation = incoming.animate([
      { transform: transformAt(0, 0, 1), offset: 0 },
      {
        transform: transformAt(
          incomingEnd.x - incomingStart.x,
          incomingEnd.y - incomingStart.y,
          scaleUp,
        ),
        offset: 1,
      },
    ], { duration: animationDuration, easing, fill: 'both' })
    const outgoingAnimation = outgoing.animate(outgoingKeyframes, {
      duration: animationDuration,
      easing,
      fill: 'both',
    })

    incomingAnimation.onfinish = finishSwap
    outgoingAnimation.onfinish = finishSwap
    animationsRef.current = [incomingAnimation, outgoingAnimation]
  }

  selectPlateRef.current = () => {
    const currentIndex = plates.findIndex((p) => p.id === plateOrder[0])
    const nextPlate = plates[(currentIndex + 1) % plates.length]
    if (nextPlate) selectPlate(nextPlate.id, false)
  }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const startAutoSwitch = () => {
      if (autoSwitchTimerRef.current !== null) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      autoSwitchTimerRef.current = window.setInterval(() => {
        if (!isSectionVisibleRef.current || document.visibilityState === 'hidden') return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        selectPlateRef.current?.()
      }, 2000)
    }

    const stopAutoSwitch = () => {
      if (autoSwitchTimerRef.current !== null) {
        window.clearInterval(autoSwitchTimerRef.current)
        autoSwitchTimerRef.current = null
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isSectionVisibleRef.current = Boolean(entry?.isIntersecting)
        if (isSectionVisibleRef.current && document.visibilityState !== 'hidden') {
          startAutoSwitch()
        } else {
          stopAutoSwitch()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(stage)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopAutoSwitch()
      } else if (isSectionVisibleRef.current) {
        startAutoSwitch()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      stopAutoSwitch()
    }
  }, [])

  const featuredPlate = plateById.get(plateOrder[0])

  return (
    <div className="signature-hospitality-showcase">
      <div className="signature-hospitality-plates">
        <div
          ref={stageRef}
          className="signature-plate-stage"
          role="group"
          aria-label="Interactive menu dishes"
        >
          <svg
            className="signature-plate-arc"
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M 90 455 C 285 625, 715 625, 910 455" />
          </svg>
          {plateOrder.map((plateId, position) => {
            const plate = plateById.get(plateId)
            const isFeatured = position === 0
            return (
              <button
                key={plate.id}
                ref={(element) => {
                  if (element) plateRefs.current.set(plate.id, element)
                  else plateRefs.current.delete(plate.id)
                }}
                type="button"
                className={`signature-plate signature-plate--${isFeatured ? 'featured' : `small-${position - 1}`}`}
                aria-label={isFeatured ? `${plate.name}, currently featured` : `Feature ${plate.name}`}
                aria-pressed={isFeatured}
                disabled={isFeatured || isAnimating}
                onClick={() => selectPlate(plate.id, true)}
              >
                <img
                  src={plate.src}
                  alt=""
                  width="512"
                  height="512"
                  loading="eager"
                  decoding="async"
                  draggable="false"
                />
              </button>
            )
          })}
        </div>
        <p className="sr-only" aria-live="polite">
          Featured dish: {featuredPlate.name}
        </p>
      </div>

      <div className="signature-hospitality-copy">
        <p className="signature-menu-eyebrow">OUR MENU</p>
        <h2 className="signature-menu-title">
          <span>A Delicious Menu for</span>
          <span>Every Occasion</span>
        </h2>
        <p className="signature-menu-description">
          Curated dishes made with fresh ingredients, rich flavours, and a passion for great food.
        </p>
        <Link className="signature-menu-link" to="/menu">
          Explore Menu <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  )
}
