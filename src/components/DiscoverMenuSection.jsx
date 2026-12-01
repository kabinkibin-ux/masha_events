import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import buffet from '../assets/gallery/buffet.jpg'
import pancakes from '../assets/gallery/pancakes.jpg'
import rice from '../assets/gallery/rice.jpg'
import salad from '../assets/gallery/salad.jpg'
import greenChickenStarter from '../assets/gallery/pexels-aboodi-18698235.jpg'
import raitaStarter from '../assets/gallery/pexels-kunal-lakhotia-781256899-29684991.jpg'
import lentilDalStarter from '../assets/gallery/pexels-nosh-caterers-2148640437-30203314.jpg'
import chickenCurry from '../assets/gallery/pexels-jackie-jabson-4621053-5894767.jpg'
import meatCurry from '../assets/gallery/pexels-kunal-lakhotia-781256899-28674565.jpg'
import riceMeatPlatter from '../assets/gallery/pexels-ali-dashti-506667798-17650172.webp'
import chocolateDessert from '../assets/gallery/chocolate-dessert-pastry-cake-5k-yw.jpg'
import raspberryDessert from '../assets/gallery/raspberry-good-fruit-plant-4k-um.jpg'
import chocolateRaspberryCake from '../assets/gallery/cake-fruit-pastry-raspberry-kj.webp'
import './DiscoverMenuSection.css'

const menuCategories = [
  {
    name: 'Veg',
    dishes: [
      { id: 'green-chicken-starter', src: greenChickenStarter, alt: 'Green herb-marinated chicken with naan, salad, and dipping sauces' },
      { id: 'seasoned-raita-starter', src: raitaStarter, alt: 'Seasoned yogurt raita topped with spices and herbs in a black bowl' },
      { id: 'yellow-dal-starter', src: lentilDalStarter, alt: 'Yellow lentil dal topped with butter, herbs, and dried red chilies' },
    ],
  },
  {
    name: 'Non-Veg',
    dishes: [
      { id: 'chicken-curry-platter', src: chickenCurry, alt: 'Chicken curry with rice and yogurt served on plates' },
      { id: 'spiced-meat-curry', src: meatCurry, alt: 'Spiced meat curry with tomato and fresh herbs in a pan' },
      { id: 'rice-and-meat-platter', src: riceMeatPlatter, alt: 'Rice and meat platter garnished with lemon and green chilli' },
    ],
  },
  {
    name: 'Events',
    dishes: [
      { id: 'rice-side', src: rice, alt: 'A plated rice dish with herbs' },
      { id: 'salad-side', src: salad, alt: 'Fresh salad with tomatoes and cheese' },
      { id: 'buffet-sides', src: buffet, alt: 'Side dishes arranged on a buffet' },
    ],
  },
  {
    name: 'Desserts',
    dishes: [
      { id: 'blueberry-pancakes', src: chocolateDessert, alt: 'Chocolate cake slice with whipped cream on a blue plate' },
      { id: 'canape-dessert', src: raspberryDessert, alt: 'Raspberry dessert on a dark plate' },
      { id: 'rice-dessert', src: chocolateRaspberryCake, alt: 'Chocolate raspberry cake with a slice on a white plate' },
    ],
  },
]

const initialCategory = menuCategories.find(({ name }) => name === 'Non-Veg')
const initialDish = initialCategory.dishes[1]

const discoverMenuContentDefaults = {
  'home.menu.heading': 'DISCOVER\nOUR MENU',
  'home.menu.description': 'Curated culinary experiences for every occasion, from intimate gatherings to grand celebrations.',
}

function getTabId(category) {
  return `discover-menu-tab-${category.name.toLowerCase().replaceAll(' ', '-')}`
}

export default function DiscoverMenuSection() {
  const content = usePublicContent(discoverMenuContentDefaults)
  const headingLines = content['home.menu.heading'].split(/\r?\n/)
  const sectionRef = useRef(null)
  const tabRefs = useRef([])
  const transitionFrameRef = useRef(null)
  const transitionTimeoutRef = useRef(null)
  const [hasEntered, setHasEntered] = useState(false)
  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const [selectedDish, setSelectedDish] = useState(initialDish)
  const [outgoingDish, setOutgoingDish] = useState(null)
  const [isFading, setIsFading] = useState(false)
  const visibleCategories = menuCategories

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setHasEntered(true)
      return undefined
    }

    let hasRevealed = false
    let observer
    const reveal = () => {
      if (hasRevealed) return
      hasRevealed = true
      setHasEntered(true)
      observer?.disconnect()
      window.removeEventListener('scroll', revealIfVisible)
    }

    const revealIfVisible = () => {
      const bounds = section.getBoundingClientRect()
      if (bounds.top < window.innerHeight && bounds.bottom > 0) {
        reveal()
        return true
      }
      return false
    }

    observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        reveal()
      }
    }, { threshold: 0.15 })

    observer.observe(section)
    window.addEventListener('scroll', revealIfVisible, { passive: true })
    revealIfVisible()

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', revealIfVisible)
    }
  }, [])

  useEffect(() => () => {
    if (transitionFrameRef.current !== null) {
      window.cancelAnimationFrame(transitionFrameRef.current)
    }
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current)
    }
  }, [])

  const showDish = (dish) => {
    if (!dish) {
      setOutgoingDish(null)
      setSelectedDish(null)
      setIsFading(false)
      return
    }
    if (dish.id === selectedDish?.id) return

    if (transitionFrameRef.current !== null) {
      window.cancelAnimationFrame(transitionFrameRef.current)
    }
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOutgoingDish(null)
      setSelectedDish(dish)
      setIsFading(false)
      transitionFrameRef.current = null
      transitionTimeoutRef.current = null
      return
    }

    setOutgoingDish(selectedDish)
    setSelectedDish(dish)
    setIsFading(false)
    transitionFrameRef.current = window.requestAnimationFrame(() => {
      transitionFrameRef.current = window.requestAnimationFrame(() => setIsFading(true))
    })
    transitionTimeoutRef.current = window.setTimeout(() => {
      setOutgoingDish(null)
      setIsFading(false)
      transitionTimeoutRef.current = null
    }, 500)
  }

  const activateCategory = (category) => {
    setActiveCategory(category)
    showDish(category.dishes[0] || null)
  }

  const handleTabKeyDown = (event, currentIndex) => {
    if (!visibleCategories.length) return
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % visibleCategories.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + visibleCategories.length) % visibleCategories.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = visibleCategories.length - 1
    else return

    event.preventDefault()
    const nextCategory = visibleCategories[nextIndex]
    activateCategory(nextCategory)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section
      ref={sectionRef}
      className={`discover-menu-section${hasEntered ? ' is-visible' : ''}`}
      aria-labelledby="discover-menu-title"
    >
      <div className="discover-menu-container">
        <div className="discover-menu-content">
          <h2 className="discover-menu-title" id="discover-menu-title">
            <span>{headingLines[0] || 'DISCOVER'}</span>
            <span>{headingLines.slice(1).join(' ') || 'OUR MENU'}</span>
          </h2>
          <span className="discover-menu-rule" aria-hidden="true" />
          <p className="discover-menu-description">
            {content['home.menu.description']}
          </p>

          <div
            className="discover-menu-tabs"
            role="tablist"
            aria-label="Menu categories"
          >
            {visibleCategories.map((category, index) => {
              const isActive = category.name === activeCategory?.name
              return (
                <button
                  key={category.name}
                  ref={(element) => { tabRefs.current[index] = element }}
                  id={getTabId(category)}
                  className={`discover-menu-tab${isActive ? ' is-active' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="discover-menu-panel"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => activateCategory(category)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  {category.name}
                </button>
              )
            })}
          </div>

          <div
            className="discover-menu-thumbnails"
            id="discover-menu-panel"
            role="tabpanel"
            aria-labelledby={activeCategory ? getTabId(activeCategory) : undefined}
            tabIndex="0"
          >
            {activeCategory ? activeCategory.dishes.map((dish) => {
              const isSelected = dish.id === selectedDish?.id
              return (
                <button
                  key={dish.id}
                  className={`discover-menu-thumbnail${isSelected ? ' is-selected' : ''}`}
                  type="button"
                  aria-label={`Feature: ${dish.alt}`}
                  aria-pressed={isSelected}
                  onClick={() => showDish(dish)}
                >
                  <img src={resolveMediaUrl(dish.src)} alt="" loading="lazy" decoding="async" />
                </button>
              )
            }) : (
              <p className="discover-menu-empty" role="status">No published menu items are available yet.</p>
            )}
          </div>

          <Link className="discover-menu-link" to="/menu">
            <span>VIEW FULL MENU</span>
            <span className="discover-menu-link-arrow" aria-hidden="true">→</span>
          </Link>
        </div>

        <figure
          className="discover-menu-featured"
          aria-label={selectedDish ? `Featured dish: ${selectedDish.alt}` : 'No featured dishes are available'}
        >
          {outgoingDish && (
            <img
              key={outgoingDish.id}
              className={`discover-menu-featured-image is-outgoing${isFading ? ' is-fading' : ''}`}
              src={outgoingDish.src}
              alt=""
              aria-hidden="true"
            />
          )}
          {selectedDish && (
            <img
              key={selectedDish.id}
              className={`discover-menu-featured-image is-current${outgoingDish && !isFading ? ' is-entering' : ''}`}
              src={selectedDish.src}
              alt={selectedDish.alt}
              decoding="async"
            />
          )}
        </figure>
      </div>
    </section>
  )
}
