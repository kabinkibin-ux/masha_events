import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import HomePage from './pages/HomePage.jsx'
import logo from './assets/masha-logo.png'
import { applyPageMetadata } from './seo.js'

const AboutUsPage = lazy(() => import('./pages/AboutUsPage.jsx'))
const BookEventPage = lazy(() => import('./pages/BookEventPage.jsx'))
const EventCategoryPage = lazy(() => import('./pages/EventCategoryPage.jsx'))
const EventDetailsPage = lazy(() => import('./pages/EventDetailsPage.jsx'))
const EventsPage = lazy(() => import('./pages/EventsPage.jsx'))
const ServicesPage = lazy(() => import('./pages/ServicesPage.jsx'))
const MenuPage = lazy(() => import('./pages/MenuPage.jsx'))
const PlaceholderPage = lazy(() => import('./pages/PlaceholderPage.jsx'))
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

const LOGO_TRANSITION_DURATION_MS = 1000

function OurWorksAlias() {
  const { pathname, search, hash } = useLocation()
  return <Navigate replace to={{ pathname: pathname.replace(/^\/our-works/i, '/events'), search, hash }} />
}

const HOME_AUTOSCROLL_TRANSITIONS = {
  waiting: ['logo-transitioning', 'cancelled'],
  'logo-transitioning': ['auto-scrolling', 'cancelled'],
  'auto-scrolling': ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

function transitionHomeAutoScroll(sequence, nextStatus, newVisit = false) {
  if (sequence.status === nextStatus) return true
  if (
    nextStatus === 'waiting'
    && newVisit
    && ['completed', 'cancelled'].includes(sequence.status)
  ) {
    sequence.status = nextStatus
    return true
  }
  if (!HOME_AUTOSCROLL_TRANSITIONS[sequence.status]?.includes(nextStatus)) return false
  sequence.status = nextStatus
  return true
}

export default function App() {
  const { pathname } = useLocation()
  const isAdminRoute = pathname.startsWith('/admin')
  const previousScrollPathnameRef = useRef(pathname)
  const heroLogoRef = useRef(null)
  const navbarLogoTargetRef = useRef(null)
  const navbarRef = useRef(null)
  const previousPathnameRef = useRef(pathname)
  const homeAutoScrollSequenceRef = useRef({ status: 'waiting' })
  const autoScrollTimerRef = useRef(null)
  const scrollCompletionTimerRef = useRef(null)
  const autoScrollTargetYRef = useRef(null)
  const scrollBehaviorRestoreFrameRef = useRef(null)
  const scrollBehaviorStateRef = useRef(null)
  const transitionFramesRef = useRef([])
  const transitionFallbackTimerRef = useRef(null)
  const transitionCompleteRef = useRef(null)
  const transitionFinishedRef = useRef(false)
  const transitionInProgressRef = useRef(false)
  const transitionIdRef = useRef(0)
  const [logoTransition, setLogoTransition] = useState(null)
  const [homeLogoFallbackVisible, setHomeLogoFallbackVisible] = useState(false)

  useLayoutEffect(() => {
    if (previousScrollPathnameRef.current === pathname) return
    previousScrollPathnameRef.current = pathname
    const root = document.documentElement
    const originalScrollBehavior = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    window.scrollTo({ top: 0, behavior: 'auto' })
    root.style.scrollBehavior = originalScrollBehavior
  }, [pathname])

  useEffect(() => {
    applyPageMetadata(pathname)
  }, [pathname])

  const clearTransitionWork = useCallback(() => {
    transitionFramesRef.current.forEach((frame) => window.cancelAnimationFrame(frame))
    transitionFramesRef.current = []
    if (transitionFallbackTimerRef.current !== null) {
      window.clearTimeout(transitionFallbackTimerRef.current)
      transitionFallbackTimerRef.current = null
    }
  }, [])

  const cancelLogoTransition = useCallback(() => {
    transitionIdRef.current += 1
    clearTransitionWork()
    transitionCompleteRef.current = null
    transitionFinishedRef.current = true
    transitionInProgressRef.current = false
    setLogoTransition(null)
  }, [clearTransitionWork])

  const finishLogoTransition = useCallback((transitionId) => {
    if (
      transitionId !== transitionIdRef.current
      || transitionFinishedRef.current
    ) return

    transitionFinishedRef.current = true
    transitionInProgressRef.current = false
    clearTransitionWork()
    setLogoTransition((current) => (
      current?.id === transitionId ? { ...current, phase: 'complete' } : current
    ))
    const onComplete = transitionCompleteRef.current
    transitionCompleteRef.current = null
    onComplete?.()
  }, [clearTransitionWork])

  useEffect(() => () => {
    transitionIdRef.current += 1
    clearTransitionWork()
    transitionCompleteRef.current = null
  }, [clearTransitionWork])

  const startLogoTransition = useCallback((onComplete) => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || transitionInProgressRef.current
    ) return false

    const source = heroLogoRef.current
    const destination = navbarLogoTargetRef.current
    const navbar = navbarRef.current
    if (!source || !destination || !navbar) {
      onComplete?.()
      return true
    }

    const sourceRect = source.getBoundingClientRect()
    const destinationRect = destination.getBoundingClientRect()

    const scale = Math.min(
      destinationRect.width / sourceRect.width,
      destinationRect.height / sourceRect.height,
    )
    const finalWidth = sourceRect.width * scale
    const finalHeight = sourceRect.height * scale
    const rect = (elementRect) => ({
      left: elementRect.left,
      top: elementRect.top,
      width: elementRect.width,
      height: elementRect.height,
    })

    clearTransitionWork()
    const transitionId = transitionIdRef.current + 1
    transitionIdRef.current = transitionId
    transitionCompleteRef.current = onComplete
    transitionFinishedRef.current = false
    transitionInProgressRef.current = true
    setLogoTransition({
      id: transitionId,
      from: rect(sourceRect),
      to: {
        left: destinationRect.left + (destinationRect.width - finalWidth) / 2,
        top: destinationRect.top + (destinationRect.height - finalHeight) / 2,
        scale,
      },
      phase: 'start',
    })
    const firstFrame = window.requestAnimationFrame(() => {
      const secondFrame = window.requestAnimationFrame(() => {
        if (transitionId !== transitionIdRef.current || transitionFinishedRef.current) return
        setLogoTransition((current) => (
          current?.id === transitionId ? { ...current, phase: 'moving' } : current
        ))
        transitionFallbackTimerRef.current = window.setTimeout(
          () => finishLogoTransition(transitionId),
          LOGO_TRANSITION_DURATION_MS + 120,
        )
      })
      transitionFramesRef.current.push(secondFrame)
    })
    transitionFramesRef.current.push(firstFrame)
    return true
  }, [clearTransitionWork, finishLogoTransition])

  useEffect(() => {
    const sequence = homeAutoScrollSequenceRef.current
    const previousPathname = previousPathnameRef.current
    const isNewHomeVisit = pathname === '/' && previousPathname !== '/'
    previousPathnameRef.current = pathname

    const clearScrollCompletionTimer = () => {
      if (scrollCompletionTimerRef.current !== null) {
        window.clearTimeout(scrollCompletionTimerRef.current)
        scrollCompletionTimerRef.current = null
      }
    }

    const restoreScrollBehavior = () => {
      if (scrollBehaviorRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollBehaviorRestoreFrameRef.current)
        scrollBehaviorRestoreFrameRef.current = null
      }
      if (scrollBehaviorStateRef.current) {
        const { root, originalScrollBehavior } = scrollBehaviorStateRef.current
        root.style.scrollBehavior = originalScrollBehavior
        scrollBehaviorStateRef.current = null
      }
    }

    const stopAutomaticScroll = () => {
      const root = document.documentElement
      const originalScrollBehavior = root.style.scrollBehavior
      if (scrollBehaviorRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollBehaviorRestoreFrameRef.current)
      }
      root.style.scrollBehavior = 'auto'
      window.scrollTo({ top: window.scrollY, behavior: 'auto' })
      scrollBehaviorStateRef.current = { root, originalScrollBehavior }
      scrollBehaviorRestoreFrameRef.current = window.requestAnimationFrame(() => {
        root.style.scrollBehavior = originalScrollBehavior
        scrollBehaviorStateRef.current = null
        scrollBehaviorRestoreFrameRef.current = null
      })
    }

    if (pathname !== '/') {
      if (sequence.status !== 'completed' && sequence.status !== 'cancelled') {
        transitionHomeAutoScroll(sequence, 'cancelled')
      }
      cancelLogoTransition()
      return undefined
    }

    if (isNewHomeVisit) {
      transitionHomeAutoScroll(sequence, 'waiting', true)
      setHomeLogoFallbackVisible(false)
    }
    if (sequence.status !== 'waiting') return undefined

    const cancelSequence = () => {
      const previousStatus = sequence.status
      if (!transitionHomeAutoScroll(sequence, 'cancelled')) return
      if (autoScrollTimerRef.current !== null) {
        window.clearTimeout(autoScrollTimerRef.current)
        autoScrollTimerRef.current = null
      }
      clearScrollCompletionTimer()
      mobileQuery.removeEventListener('change', handleMobileChange)
      autoScrollTargetYRef.current = null
      window.removeEventListener('scrollend', handleScrollEnd)
      if (previousStatus === 'waiting') {
        cancelLogoTransition()
        setHomeLogoFallbackVisible(true)
      }
      if (previousStatus === 'auto-scrolling') stopAutomaticScroll()
    }

    const hero = document.querySelector('[data-home-hero]')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hidden = document.visibilityState === 'hidden'
    if (!hero || reducedMotion || hidden) {
      transitionHomeAutoScroll(sequence, 'cancelled')
      setHomeLogoFallbackVisible(true)
      return undefined
    }

    const isStillAtHero = () => {
      const bounds = hero.getBoundingClientRect()
      return window.scrollY <= 1 && bounds.top >= -1 && bounds.bottom > window.innerHeight * 0.25
    }

    if (!isStillAtHero()) {
      transitionHomeAutoScroll(sequence, 'cancelled')
      setHomeLogoFallbackVisible(true)
      return undefined
    }

    const finishAutoScroll = () => {
      if (!transitionHomeAutoScroll(sequence, 'completed')) return
      clearScrollCompletionTimer()
      mobileQuery.removeEventListener('change', handleMobileChange)
      autoScrollTargetYRef.current = null
      window.removeEventListener('scrollend', handleScrollEnd)
    }

    const handleScrollEnd = () => {
      if (sequence.status !== 'auto-scrolling' || autoScrollTargetYRef.current === null) return
      if (Math.abs(window.scrollY - autoScrollTargetYRef.current) <= 2) finishAutoScroll()
    }

    let touchStart = null
    const handleWheel = (event) => {
      if (event.deltaY !== 0 || event.deltaX !== 0) cancelSequence()
    }
    const handleTouchStart = (event) => {
      const touch = event.touches[0]
      if (touch) touchStart = { x: touch.clientX, y: touch.clientY }
    }
    const handleTouchMove = (event) => {
      const touch = event.touches[0]
      if (!touch || !touchStart) return
      if (Math.abs(touch.clientX - touchStart.x) > 8 || Math.abs(touch.clientY - touchStart.y) > 8) {
        cancelSequence()
        touchStart = null
      }
    }
    const handleTouchEnd = () => {
      touchStart = null
    }
    const handleKeyDown = (event) => {
      const scrollKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']
      if (!scrollKeys.includes(event.key) && event.code !== 'Space') return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.target instanceof Element &&
        event.target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return
      cancelSequence()
    }
    const handleScroll = () => {
      if (
        ['waiting', 'logo-transitioning'].includes(sequence.status)
        && !isStillAtHero()
      ) cancelSequence()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') cancelSequence()
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd, { passive: true })
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true })
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('scrollend', handleScrollEnd)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const mobileQuery = window.matchMedia('(max-width: 767px)')
    const handleMobileChange = (event) => {
      if (!event.matches) return
      if (sequence.status === 'auto-scrolling') {
        stopAutomaticScroll()
      }
      cancelAutoScroll()
    }
    mobileQuery.addEventListener('change', handleMobileChange)

    autoScrollTimerRef.current = window.setTimeout(() => {
      autoScrollTimerRef.current = null
      if (
        sequence.status !== 'waiting'
        || document.visibilityState === 'hidden'
        || !isStillAtHero()
      ) {
        if (sequence.status === 'waiting') {
          transitionHomeAutoScroll(sequence, 'cancelled')
          setHomeLogoFallbackVisible(true)
        }
        return
      }
      if (!transitionHomeAutoScroll(sequence, 'logo-transitioning')) return

      const started = startLogoTransition(() => {
        if (sequence.status !== 'logo-transitioning') return
        if (document.visibilityState === 'hidden' || !isStillAtHero()) {
          transitionHomeAutoScroll(sequence, 'cancelled')
          cancelLogoTransition()
          return
        }
        if (mobileQuery.matches) {
          finishAutoScroll()
          return
        }
        const section = document.getElementById('who-we-are-section')
        if (!section) {
          transitionHomeAutoScroll(sequence, 'cancelled')
          return
        }

        const navbarBottom = navbarRef.current?.getBoundingClientRect().bottom ?? 0
        const targetY = Math.max(
          0,
          section.getBoundingClientRect().top + window.scrollY - navbarBottom,
        )
        autoScrollTargetYRef.current = targetY
        transitionHomeAutoScroll(sequence, 'auto-scrolling')
        window.scrollTo({ top: targetY, behavior: 'smooth' })
        scrollCompletionTimerRef.current = window.setTimeout(finishAutoScroll, 2000)
      })
      if (!started && sequence.status === 'logo-transitioning') {
        transitionHomeAutoScroll(sequence, 'cancelled')
        cancelLogoTransition()
      }
    }, 2000)

    return () => {
      if (autoScrollTimerRef.current !== null) {
        window.clearTimeout(autoScrollTimerRef.current)
        autoScrollTimerRef.current = null
      }
      clearScrollCompletionTimer()
      mobileQuery.removeEventListener('change', handleMobileChange)
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('touchcancel', handleTouchEnd)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('scrollend', handleScrollEnd)
      document.removeEventListener('visibilitychange', handleVisibilityChange)

      if (sequence.status === 'logo-transitioning' || sequence.status === 'auto-scrolling') {
        const wasAutoScrolling = sequence.status === 'auto-scrolling'
        transitionHomeAutoScroll(sequence, 'cancelled')
        cancelLogoTransition()
        if (wasAutoScrolling) stopAutomaticScroll()
      }
      restoreScrollBehavior()
    }
  }, [cancelLogoTransition, pathname, startLogoTransition])

  return (
    <>
      {isAdminRoute ? (
        <Suspense fallback={null}>
          <AdminApp />
        </Suspense>
      ) : (
        <>
          <Navbar
            logoTargetRef={navbarLogoTargetRef}
            navbarRef={navbarRef}
            showHomeLogo={homeLogoFallbackVisible}
          />
          {logoTransition && (
            <img
              src={logo}
              alt="Masha Catering & Events"
              aria-hidden="true"
              className="pointer-events-none fixed z-[60] max-w-none"
              style={{
                left: logoTransition.from.left,
                top: logoTransition.from.top,
                width: logoTransition.from.width,
                height: logoTransition.from.height,
                objectFit: 'contain',
                transformOrigin: 'top left',
                transform: logoTransition.phase === 'start'
                  ? 'translate3d(0, 0, 0) scale(1)'
                  : `translate3d(${logoTransition.to.left - logoTransition.from.left}px, ${logoTransition.to.top - logoTransition.from.top}px, 0) scale(${logoTransition.to.scale})`,
                transition: logoTransition.phase === 'moving'
                  ? `transform ${LOGO_TRANSITION_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                  : 'none',
              }}
              onTransitionEnd={(event) => {
                if (event.propertyName !== 'transform' || logoTransition.phase !== 'moving') return
                finishLogoTransition(logoTransition.id)
              }}
            />
          )}
          <main>
            <Suspense fallback={null}>
              <Routes>
                <Route
                  path="/"
                  element={
                    <HomePage
                      heroLogoRef={heroLogoRef}
                      logoTransitionStarted={Boolean(logoTransition) || homeLogoFallbackVisible}
                    />
                  }
                />
                <Route path="/about" element={<AboutUsPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/packages" element={<Navigate to="/menu#packages" replace />} />
                <Route path="/customization" element={<Navigate to="/menu#customization" replace />} />
                <Route path="/events/:categorySlug/:eventSlug" element={<EventDetailsPage />} />
                <Route path="/events/:categorySlug" element={<EventCategoryPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/our-works/*" element={<OurWorksAlias />} />
                <Route path="/gallery" element={<Navigate to="/events" replace />} />
                <Route path="/contact" element={<PlaceholderPage title="Contact Us" />} />
                <Route path="/book-event" element={<BookEventPage />} />
                <Route path="*" element={<PlaceholderPage title="Page not found" />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <WhatsAppButton />
        </>
      )}
    </>
  )
}
