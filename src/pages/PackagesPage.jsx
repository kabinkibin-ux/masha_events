import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { usePublicList } from '../services/publicData.js'
import packagesBannerImage from '../assets/gallery/Opulent Gold-Toned Banquet Table-3.webp'
import './PackagesPage.css'

const packageFaqs = [
  {
    question: 'Can we customize the dishes inside a catering package?',
    answer:
      'Yes. While our Essential package follows a curated standard menu, Classic, Premium, and Luxury packages can be customized around your cuisine preferences, event theme, and regional specialties. You can also build a tailored menu anytime from our Customization page.',
  },
  {
    question: 'What is the minimum guest count required to book a package?',
    answer:
      'We cater everything from intimate home celebrations starting around 25–30 guests to grand weddings and corporate events for 1,000+ attendees. Share your expected headcount when enquiring so we can recommend the best package and staffing ratio.',
  },
  {
    question: 'Are service staff, buffet setup, and live counters included in the price?',
    answer:
      'Buffet presentation and service coordination are included across our packages. Higher tiers add multi-starter spreads, live food counters, upgraded tableware, and a dedicated hospitality team. Any optional add-ons are clearly itemized in your quote.',
  },
  {
    question: 'Do you accommodate vegetarian, Jain, vegan, or allergy-specific diets?',
    answer:
      'Yes. We offer 100% vegetarian menus as well as mixed vegetarian and non-vegetarian spreads prepared in segregated zones. Jain, vegan, nut-free, and gluten-conscious dishes can be planned in advance during menu finalization.',
  },
  {
    question: 'How far in advance should we book our catering package?',
    answer:
      'We recommend booking 2–4 weeks ahead for birthdays, housewarmings, and corporate gatherings, and 2–3 months in advance for weddings and peak-season weekends. Last-minute requests are accommodated subject to kitchen and staff availability.',
  },
  {
    question: 'Can we arrange a menu tasting or consultation before confirming?',
    answer:
      'Yes, curated tastings and menu consultations are available for weddings and large celebrations once we review your tentative date, guest count, and preferred tier. Submit an enquiry and our team will coordinate your consultation.',
  },
]

const pricingPlans = [
  {
    name: 'ESSENTIAL',

    inclusions: [
      'Standard menu',
      'Welcome drink',
      'Main course',
      'Basic dessert',
      'Buffet service',
    ],
    price: '₹299',
  },
  {
    name: 'CLASSIC',

    inclusions: [
      'Customized menu',
      'Welcome drinks',
      'Starters & main course',
      'Dessert selection',
      'Professional service',
    ],
    price: '₹499',
  },
  {
    name: 'PREMIUM',

    inclusions: [
      'Premium menu',
      'Multiple starters',
      'Live food counter',
      'Premium desserts',
      'Elegant dining setup',
    ],
    price: '₹799',
  },
  {
    name: 'LUXURY',

    inclusions: [
      'Exclusive customized menu',
      'Premium beverages',
      'Multiple live food counters',
      'Luxury dining setup',
      'Dedicated service team',
    ],
    price: '₹1,199',
  },
]

export default function PackagesPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const pricingData = usePublicList('/public/pricing', pricingPlans)
  const plans = pricingData.available
    ? pricingData.items.map((item) => ({
      ...item,
      name: item.name || item.title || 'Package',
      description: item.description || '',
      inclusions: Array.isArray(item.inclusions) ? item.inclusions : [],
      price: typeof item.price === 'number'
        ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: item.currency || 'INR',
          maximumFractionDigits: 0,
        }).format(item.price)
        : item.price || '',
    }))
    : pricingPlans

  const toggleFaq = (index) => {
    setOpenFaqIndex((current) => (current === index ? -1 : index))
  }

  return (
    <div className="packages-page">
      <section className="packages-hero" aria-labelledby="packages-hero-title">
        <img
          className="packages-hero-photo"
          src={packagesBannerImage}
          alt="Luxury gold-toned banquet table prepared for catering"
          fetchPriority="high"
        />
        <div className="packages-hero-content">

          <h1 id="packages-hero-title">Thoughtful Packages</h1>
          <p className="packages-hero-script">for Every Celebration.</p>
          <span className="packages-hero-rule" aria-hidden="true" />
          <p className="packages-hero-description">

            <br />

          </p>
        </div>
        <svg
          className="packages-hero-wave"
          viewBox="0 0 700 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 48 C92 48 151 7 249 12 S393 72 493 51 S612 14 700 23" />
          <path d="M0 57 C92 57 151 16 249 21 S393 81 493 60 S612 23 700 32" />
        </svg>
      </section>

      <section className="pricing-plans" id="package-plans" aria-labelledby="packages-title">
        <div className="pricing-plans-inner">
          <div className="pricing-plans-heading">

            <h2 className="pricing-plans-title" id="packages-title">Our Packages</h2>
          </div>
          <div className="pricing-plans-grid">
            {plans.map((plan) => {
              const planName = plan.name.toLowerCase()
                .replace(/(^|\s)\S/g, (character) => character.toUpperCase())

              return (
                <article className="pricing-plan" key={plan.name}>
                  <h2 className="pricing-plan-name">{planName}</h2>
                  <p className="pricing-plan-price">{plan.price}</p>
                  <p className="pricing-plan-per-person">Per person</p>
                  <Link
                    className="pricing-plan-enquire"
                    to={`/book-event?eventTitle=${encodeURIComponent(planName)}`}
                  >
                    ENQUIRE <span aria-hidden="true">→</span>
                  </Link>
                  <span className="pricing-plan-divider" aria-hidden="true" />
                  <ul className="pricing-plan-inclusions">
                    {plan.inclusions.map((inclusion) => (
                      <li key={inclusion}>
                        <span aria-hidden="true">✓</span>
                        <span>{inclusion}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="packages-faq" aria-labelledby="packages-faq-title">
        <div className="packages-faq-inner">
          <div className="packages-faq-heading">
            <div className="pricing-plans-eyebrow">
              <span aria-hidden="true" />
              <p>PACKAGE QUESTIONS</p>
              <span aria-hidden="true" />
            </div>
            <h2 className="packages-faq-title" id="packages-faq-title">Frequently Asked Questions</h2>
            <p className="packages-faq-subtitle">
              Clear answers on customization, guest counts, inclusions, and bookings.
            </p>
          </div>

          <div className="packages-faq-list">
            {packageFaqs.map((faq, index) => {
              const isOpen = openFaqIndex === index
              const buttonId = `package-faq-trigger-${index}`
              const panelId = `package-faq-panel-${index}`

              return (
                <article className={`packages-faq-item${isOpen ? ' is-open' : ''}`} key={faq.question}>
                  <h3 className="packages-faq-question">
                    <button
                      id={buttonId}
                      type="button"
                      className="packages-faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFaq(index)}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className="packages-faq-icon" size={20} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="packages-faq-panel"
                    hidden={!isOpen}
                  >
                    <p>{faq.answer}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="packages-cta" aria-labelledby="packages-cta-title">
        <div className="packages-cta-inner">
          <h2 className="packages-cta-title" id="packages-cta-title">
            Ready to plan your unforgettable feast?
          </h2>
          <Link className="packages-cta-button" to="/book-event">
            Get In Touch With Our Team
          </Link>
        </div>
      </section>
    </div>
  )
}
