import { formatPaise, priceUnits } from '../../server/src/lib/eventPricing.js'

const groups = [
  ['package', 'Package base'], ['meal', 'Meal upgrade'],
  ['service', 'Additional services'], ['counter', 'Counters'], ['fees', 'Other charges'], ['tax', 'Tax'],
]

export default function EventQuoteSummary({ quotation, itemized = false }) {
  if (!quotation) return null
  if (quotation.overflow) return <p>This selection exceeds the supported estimate range.</p>
  const visibleGroups = Object.hasOwn(quotation.totals, 'dish')
    ? [...groups.slice(0, 2), ['dish', 'Selected dishes'], ...groups.slice(2)]
    : groups

  return (
    <section className={itemized ? 'admin-enquiry-message' : 'event-builder-quote'} aria-label="Estimated quotation">
      {itemized && <h3>Estimated quotation</h3>}
      <dl>
        {visibleGroups.map(([key, label]) => {
          const pending = quotation.pending.some(({ category }) => category === key)
          if (['meal', 'fees', 'tax'].includes(key) && !quotation.totals[key] && !pending) return null
          return <div key={key}><dt>{label}</dt><dd>{pending && !quotation.totals[key] ? 'On request' : formatPaise(quotation.totals[key])}{pending && quotation.totals[key] > 0 ? ' + on request' : ''}</dd></div>
        })}
        <div className="event-builder-quote-total">
          <dt>{quotation.pending.length ? 'Estimated total of priced items' : 'Estimated event total'}</dt>
          <dd>{quotation.lines.length ? formatPaise(quotation.totalPaise) : 'On request'}</dd>
        </div>
        {quotation.lines.length > 0 && <div><dt>Effective cost per guest</dt><dd>{formatPaise(quotation.perGuestPaise)}</dd></div>}
      </dl>
      {itemized && (
        <ul>
          {quotation.lines.map((line) => <li key={line.id}>{line.name} · {line.unit === 'percentage'
            ? `${line.basisPoints / 100}%`
            : `${formatPaise(line.pricePaise)} ${priceUnits[line.unit]} × ${line.quantity}`}
            {line.creditPaise > 0 ? ` · ${formatPaise(line.creditPaise)} included credit` : ''}
            {' · '}{formatPaise(line.totalPaise)}
          </li>)}
          {quotation.pending.map(({ id, name }) => <li key={id}>{name} · On request</li>)}
        </ul>
      )}
      <p>Estimate subject to confirmation by the catering team.</p>
    </section>
  )
}
