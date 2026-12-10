import { useState } from 'react'
import { Link } from 'react-router-dom'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import { usePublicList, EMPTY_PUBLIC_LIST } from '../services/publicData.js'
import { formatPaise, validPaise } from '../../server/src/lib/eventPricing.js'
import './MealSelections.css'

export function BundleDishes({ bundle }) {
  return <ul>{bundle.dishes.map(({ id, name }) => <li key={id}>{name}</li>)}</ul>
}

export default function MealSelections() {
  const { items, loading, error } = usePublicList('/public/meal-bundles', EMPTY_PUBLIC_LIST)
  const [expandedId, setExpandedId] = useState(null)
  return (
    <section className="meal-selections" id="meal-selections" tabIndex={-1} aria-labelledby="meal-selections-title">
      <h2 id="meal-selections-title">Meal Selections</h2>
      {loading && <p role="status">Loading meal selections…</p>}
      {!loading && !items.length && <p>{error ? 'Meal selections could not be loaded.' : 'No meal bundles are currently listed.'}</p>}
      <div className="meal-selections-grid">
        {items.map((bundle) => {
          const isExpanded = expandedId === bundle.id
          const dishesId = `meal-selection-dishes-${bundle.id}`
          return (
            <article key={bundle.id}>
              {bundle.image && <img src={resolveMediaUrl(bundle.image)} alt="" loading="lazy" decoding="async" />}
              <div className="meal-selection-copy">
                <h3>{bundle.name}</h3>
                <p>{bundle.dietary === 'vegetarian' ? 'Vegetarian' : 'Non-Vegetarian'} · {validPaise(bundle.pricePaise) ? `${formatPaise(bundle.pricePaise)} per guest` : 'Price on request'}</p>
                {bundle.description && <p>{bundle.description}</p>}
                {bundle.minimumGuests > 1 && <p>Minimum {bundle.minimumGuests} guests</p>}
                <button type="button" className="meal-selection-toggle" aria-expanded={isExpanded} aria-controls={dishesId}
                  onClick={() => setExpandedId(isExpanded ? null : bundle.id)}>
                  View Included Dishes <span className="sr-only">for {bundle.name}</span>
                </button>
                <div className="meal-selection-dishes" id={dishesId} data-open={isExpanded}
                  inert={!isExpanded ? '' : undefined}>
                  <div><BundleDishes bundle={bundle} /></div>
                </div>
                <Link to={`/menu?meal=${encodeURIComponent(bundle.id)}#customization`}>Select Meal <span className="sr-only">{bundle.name}</span></Link>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
