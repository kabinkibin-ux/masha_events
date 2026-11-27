import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api.js'
import grilledChicken from '../assets/gallery/grilled-chicken.jpg'
import menuHeroFood from '../assets/menu-hero-food.png'
import mainCourse from '../assets/gallery/pexels-jackie-jabson-4621053-5894767.jpg'
import './MenuPage.css'
import { resolveMediaUrl } from '../services/mediaUrl.js'

export default function MenuPage() {
  const [activeCategory, setActiveCategory] = useState('All Menu')
  const [menuData, setMenuData] = useState(null)

  useEffect(() => {
    let active = true
    apiRequest('/public/menu')
      .then((data) => {
        if (active) setMenuData({
          categories: Array.isArray(data?.categories) ? data.categories : [],
          items: Array.isArray(data?.items) ? data.items : [],
        })
      })
      .catch((error) => {
        console.error('Unable to load published menu items; keeping the featured categories visible.', error)
        if (active) setMenuData(null)
      })
    return () => { active = false }
  }, [])

  const publicCategories = menuData
    ? menuData.categories.filter((category) => category.isPublished !== false)
    : []
  const categoryNames = [
    'All Menu',
    ...publicCategories
      .map((category) => category.name)
      .filter((name, index, names) => name && names.indexOf(name) === index),
  ]
  const selectedCategory = publicCategories.find((category) => category.name === activeCategory)
  const publishedItems = menuData?.items.filter((item) => (
    item.isPublished !== false && item.isAvailable !== false
  )) || []
  const visibleItems = publishedItems.filter((item) => {
    if (activeCategory === 'All Menu') return true
    const selectedId = selectedCategory?._id || selectedCategory?.id
    const categoryId = String(item.categoryId || item.categoryId?._id || '')
    return categoryId === String(selectedId || '')
      || categoryId === String(selectedCategory?.slug || '')
      || item.category === activeCategory
      || item.categoryName === activeCategory
  })

  const selectCategory = (category) => setActiveCategory(category)

  const scrollToMenuItems = () => {
    const target = document.getElementById('menu-items') || document.getElementById('menu-category-nav')
    target?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="menu-page">
      <section className="menu-hero" aria-labelledby="menu-hero-heading">
        <div className="menu-hero-content">
          <div className="menu-hero-copy">
            <p className="menu-hero-eyebrow"><span aria-hidden="true" />OUR MENU</p>
            <h1 id="menu-hero-heading">
              <span>A Delicious</span>
              <span>Menu for</span>
              <em>Every Occasion</em>
            </h1>
            <p className="menu-hero-description">
              Curated dishes made with fresh ingredients, rich flavours, and a passion for great food.
            </p>
            <button type="button" className="menu-hero-button" onClick={scrollToMenuItems}>
              Explore Menu <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="menu-hero-image">
            <img
              src={menuHeroFood}
              alt="Grilled chicken salad with arugula and tomatoes on a white plate"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
        <svg
          className="menu-hero-wave"
          viewBox="0 0 1600 70"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 39C170 5 272 66 446 43s267-45 416-11 278 38 411 5 226-31 327-4" />
          <path d="M0 46C170 12 272 73 446 50s267-45 416-11 278 38 411 5 226-31 327-4" />
        </svg>
      </section>

      <nav id="menu-category-nav" className="menu-category-nav" aria-label="Menu categories">
        {categoryNames.map((category) => (
          <button
            key={category}
            className={`menu-category-button${activeCategory === category ? ' is-active' : ''}`}
            type="button"
            aria-pressed={activeCategory === category}
            onClick={() => selectCategory(category)}
          >
            {category}
          </button>
        ))}
      </nav>

      {publishedItems.length > 0 && (
        <section
          className="menu-browse-section"
          id="menu-items"
          aria-label="Available menu items"
        >
          {visibleItems.length > 0 ? (
            <div className="menu-dish-list" aria-live="polite">
              {visibleItems.map((item, index) => {
                const image = typeof item.image === 'string' ? item.image : item.image?.url
                return (
                  <article
                    className={`menu-dish-row${index % 2 === 1 ? ' menu-dish-row--reverse' : ''}`}
                    key={item.id || item._id || item.slug}
                  >
                    <figure className="menu-dish-media">
                      <img
                        src={resolveMediaUrl(image) || mainCourse}
                        alt={item.altText || item.name}
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                    <div className="menu-dish-copy">
                      <h2>{item.name}</h2>
                      {item.description && <p>{item.description}</p>}
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="menu-empty-state" role="status">
              No published menu items are available in this category yet.
            </p>
          )}
        </section>
      )}

      <section className="menu-event-cta" aria-labelledby="menu-event-cta-title">
        <div className="menu-event-cta-inner">
          <div className="menu-event-cta-image">
            <img
              src={grilledChicken}
              alt="Grilled chicken served with fresh greens and tomatoes"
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
            <Link className="menu-event-cta-button" to="/book-event">
              Plan Your Menu <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
