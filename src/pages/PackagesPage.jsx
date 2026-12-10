import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-700.css'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import { configurePackage, defaultPackages, findPackageRecord } from '../../server/src/lib/defaultPackages.js'
import { packagePriceParts } from '../../server/src/lib/eventPricing.js'
import { demoGuestPrices } from '../../server/src/lib/demoPricing.js'
import buffet from '../assets/gallery/buffet.jpg'
import floralStage from '../assets/services-hero/photos/engagement.webp'
import gardenReception from '../assets/gallery/garden-dining-setup.webp'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import { usePublicList } from '../services/publicData.js'
import './PackagesPage.css'

const defaultPhotos = [buffet, floralStage, gardenReception]

function PackagePanel({ plan, image, pricing }) {
  const panel = useRef(null)
  const { name, inclusions, addOns } = plan
  const packageName = `${name} Package`
  const price = packagePriceParts(pricing).find((part) => part.endsWith(' per guest'))
    ?? packagePriceParts({ priceMethod: 'per-guest', guestPaise: demoGuestPrices[plan.slug] })[0]

  useEffect(() => {
    const article = panel.current
    if (!('IntersectionObserver' in window) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      article.classList.add('packages-row--revealed')
      observer.disconnect()
    }, { threshold: 0.05 })
    observer.observe(article)
    return () => observer.disconnect()
  }, [])

  return (
    <article className="packages-row" ref={panel}>
      <div className="packages-photo">
        <img src={image} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="packages-panel">
        <div className="packages-name">
          <h3>{name} <em>Package</em></h3>
        </div>
        <div className="packages-details">
          <h4 className="packages-service-label">Included services</h4>
          <ul className="packages-services packages-inclusions" aria-label="Included services">
            {inclusions.map((item) => (
              <li key={item}><Check aria-hidden="true" />{item}</li>
            ))}
          </ul>
          {addOns.length > 0 && (
            <div className="packages-add-ons">
              <h4 className="packages-service-label">Optional add-ons</h4>
              <ul className="packages-services" aria-label="Optional add-ons">
                {addOns.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}
          <Link
            className="packages-price"
            to={`/book-event?${new URLSearchParams({ package: packageName })}`}
            aria-label={`${price} · Book an event with the ${packageName}`}
          >
            {price}
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function PackagesPage() {
  const { items, loading } = usePublicList('/public/pricing', defaultPackages)
  const published = items.filter((item) => item.isPublished !== false)

  return (
    <section className="packages-page" id="packages" tabIndex={-1} aria-labelledby="packages-title">
      <div className="packages-layout" id="package-plans" tabIndex={-1}>
        <header className="packages-heading">
          <p className="packages-kicker">Our Packages</p>
          <h2 id="packages-title">Choose Your Event Package</h2>
        </header>

        <div className="packages-list" aria-busy={loading}>
          {defaultPackages.map((plan, index) => {
            const record = findPackageRecord(published, plan.slug)
            return (
              <PackagePanel key={plan.slug} plan={configurePackage(plan, record)} pricing={record} image={resolveMediaUrl(record?.image) || defaultPhotos[index]} />
            )
          })}
        </div>
      </div>
    </section>
  )
}
