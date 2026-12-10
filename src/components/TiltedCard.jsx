import { useEffect, useRef } from 'react'
import './TiltedCard.css'

export default function TiltedCard({
  imageSrc,
  altText = '',
  captionText = '',
  containerHeight = '300px',
  containerWidth = '100%',
  imageHeight = '100%',
  imageWidth = '100%',
  scaleOnHover = 1.03,
  rotateAmplitude = 12,
  perspective = 1200,
  smoothness = 0.7,
  parallax = 0.5,
  glare = 0,
  shadow = 0,
  radius = 0,
  showTooltip = false,
  flipOnClick = false,
  floating = false,
  gyroscope = false,
  trackWindow = false,
  intro = false,
  className = '',
  children,
}) {
  const containerRef = useRef(null)
  const innerRef = useRef(null)
  const glareRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    const inner = innerRef.current
    if (!container || !inner) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarsePointer = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    if (reducedMotion || coarsePointer) {
      inner.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)'
      return
    }

    const stiffness = Math.max(0.04, (1 - Math.min(0.95, smoothness)) * 0.35 + 0.04)
    const damping = 0.78

    let targetRx = 0
    let targetRy = 0
    let targetScale = 1
    let currentRx = 0
    let currentRy = 0
    let currentScale = 1
    let velRx = 0
    let velRy = 0
    let velScale = 0
    let rafId = null

    const applyTransform = () => {
      inner.style.transform = `rotateX(${currentRx.toFixed(3)}deg) rotateY(${currentRy.toFixed(3)}deg) scale(${currentScale.toFixed(4)})`
      if (parallax > 0) {
        inner.style.setProperty('--tilted-parallax-x', `${(currentRy * parallax * 0.4).toFixed(2)}px`)
        inner.style.setProperty('--tilted-parallax-y', `${(-currentRx * parallax * 0.4).toFixed(2)}px`)
      }
    }

    const step = () => {
      velRx = (velRx + (targetRx - currentRx) * stiffness) * damping
      velRy = (velRy + (targetRy - currentRy) * stiffness) * damping
      velScale = (velScale + (targetScale - currentScale) * stiffness) * damping

      currentRx += velRx
      currentRy += velRy
      currentScale += velScale

      applyTransform()

      const settled =
        Math.abs(targetRx - currentRx) < 0.01 &&
        Math.abs(targetRy - currentRy) < 0.01 &&
        Math.abs(targetScale - currentScale) < 0.0005 &&
        Math.abs(velRx) < 0.01 &&
        Math.abs(velRy) < 0.01 &&
        Math.abs(velScale) < 0.0005

      if (settled) {
        currentRx = targetRx
        currentRy = targetRy
        currentScale = targetScale
        applyTransform()
        rafId = null
        return
      }

      rafId = window.requestAnimationFrame(step)
    }

    const startLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(step)
      }
    }

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') return
      const rect = container.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      const clampedX = Math.max(-1, Math.min(1, nx))
      const clampedY = Math.max(-1, Math.min(1, ny))

      targetRx = -clampedY * rotateAmplitude
      targetRy = clampedX * rotateAmplitude
      targetScale = scaleOnHover

      if (glareRef.current && glare > 0) {
        const px = ((clampedX + 1) * 50).toFixed(1)
        const py = ((clampedY + 1) * 50).toFixed(1)
        glareRef.current.style.opacity = String(glare)
        glareRef.current.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(255,255,255,0.45), transparent 60%)`
      }

      if (tooltipRef.current && showTooltip) {
        tooltipRef.current.style.opacity = '1'
        tooltipRef.current.style.transform = `translate(${e.clientX - rect.left + 12}px, ${e.clientY - rect.top + 12}px)`
      }

      startLoop()
    }

    const handlePointerLeave = () => {
      targetRx = 0
      targetRy = 0
      targetScale = 1
      if (glareRef.current) glareRef.current.style.opacity = '0'
      if (tooltipRef.current) tooltipRef.current.style.opacity = '0'
      startLoop()
    }

    const targetEl = trackWindow ? window : container
    targetEl.addEventListener('pointermove', handlePointerMove, { passive: true })
    container.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      targetEl.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointerleave', handlePointerLeave)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [
    rotateAmplitude,
    scaleOnHover,
    smoothness,
    parallax,
    glare,
    showTooltip,
    trackWindow,
    flipOnClick,
    floating,
    gyroscope,
    intro,
  ])

  return (
    <figure
      ref={containerRef}
      className={`tilted-card ${className}`.trim()}
      style={{
        width: containerWidth,
        height: containerHeight,
        perspective: `${perspective}px`,
        borderRadius: radius ? `${radius}px` : undefined,
      }}
    >
      <div
        ref={innerRef}
        className="tilted-card__inner"
        style={{
          width: imageWidth,
          height: imageHeight,
          borderRadius: radius ? `${radius}px` : undefined,
          boxShadow: shadow > 0 ? `0 20px 40px rgba(0, 0, 0, ${shadow})` : undefined,
        }}
      >
        {children ? (
          children
        ) : (
          imageSrc && <img src={imageSrc} alt={altText} className="tilted-card__img" />
        )}
        {glare > 0 && <div ref={glareRef} className="tilted-card__glare" aria-hidden="true" />}
      </div>
      {showTooltip && captionText && (
        <figcaption ref={tooltipRef} className="tilted-card__caption">
          {captionText}
        </figcaption>
      )}
    </figure>
  )
}
