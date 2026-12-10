import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { BriefcaseBusiness, CakeSlice, Check, ChevronDown, Gem, Gift, House } from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-600.css'
import { defaultPackages } from '../../server/src/lib/defaultPackages.js'
import {
  buffetTiers, buildYourOwn, counterGroups, describeSelections, eventTypes, foodPreferences, serviceGroups,
} from '../../server/src/lib/customizationRules.js'
import drinksPhoto from '../assets/gallery/lemonade-pitcher.webp'
import dessertPhoto from '../assets/gallery/cake-fruit-pastry-raspberry-kj.webp'
import snackPhoto from '../assets/gallery/canapes.jpg'
import popcornPhoto from '../assets/gallery/popcorn-bowl.webp'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import EventQuoteSummary from '../components/EventQuoteSummary.jsx'
import { BundleDishes } from './MealSelections.jsx'
import { bundleCompatible, calculateEventQuote, formatPaise, getMealBundle, getPackageBundles, maxQuantity, mealAllowancePerGuest, packagePriceParts, priceUnits, quoteFingerprint, validPaise } from '../../server/src/lib/eventPricing.js'
import './CustomizationPage.css'

const steps = [
  ['Event Details', 'What are you celebrating?'],
  ['Choose Package', 'Choose your package'],
  ['Food Menu', 'Choose Your Food Menu'],
  ['Event Services', 'Make It Your Occasion'],
  ['Additional Counters', 'Add Something Special'],
  ['Review Summary', 'Review Your Event'],
  ['Submit Enquiry', "Let's Plan Your Celebration"],
]
const eventIcons = [Gem, Gift, CakeSlice, BriefcaseBusiness, Gift, House]
const counterPhotos = [drinksPhoto, popcornPhoto, dessertPhoto, snackPhoto]
const draftKey = 'masha-event-customization-v2'
const emptyCatalog = { bundles: [], options: [], packageIds: defaultPackages.map(({ slug }) => slug) }
const emptyChoice = { enabled: false, optionIds: [] }
const successMessage = 'Thank you! Your event requirements have been received. Our team will contact you with a customized quotation.'

function today() {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 10)
}

function initialPlan(requestedPackage, requestedMeal, entryKey) {
  let draft
  try { draft = JSON.parse(sessionStorage.getItem(draftKey)) } catch { /* Storage may be unavailable. */ }
  const state = {
    step: 0, reached: 0, eventTypeId: '', guestCount: '', eventDate: '', location: '', servingTime: '',
    packageId: '', bundleIds: null, choices: {},
    eventNotes: '', staffNotes: '', serviceNotes: '', counterNotes: '', entryKey: '',
  }
  for (const field of Object.keys(state)) {
    if (draft && Object.hasOwn(draft, field)) state[field] = draft[field]
  }
  if (state.entryKey !== entryKey && defaultPackages.some(({ slug }) => slug === requestedPackage)) {
    state.packageId = requestedPackage
  }
  if (state.bundleIds === null && draft?.bundleId) state.bundleIds = [draft.bundleId]
  if (state.entryKey !== entryKey && requestedMeal) state.bundleIds = [requestedMeal]
  state.entryKey = entryKey
  return state
}

function eventError(state) {
  if (!eventTypes.some(({ id }) => id === state.eventTypeId)) return 'Choose an event type.'
  const guests = Number(state.guestCount)
  if (!Number.isInteger(guests) || guests < 1 || guests > 100000) return 'Enter a whole number from 1 to 100,000 for the guest count.'
  if (!state.eventDate || state.eventDate < today()) return 'Choose today or a future event date.'
  if (state.location.trim().length < 2) return 'Enter the event location or venue.'
  if (!state.servingTime) return 'Choose your preferred serving time.'
  return ''
}

function TextField({ label, multiline, wide, ...props }) {
  const Field = multiline ? 'textarea' : 'input'
  return (
    <label className={wide ? 'event-builder-field event-builder-field--wide' : 'event-builder-field'}>
      <span>{label}</span>
      <Field {...props} />
    </label>
  )
}

const mealFilters = [
  ['all', 'All Meals'],
  ['vegetarian', 'Vegetarian'],
  ['non-vegetarian', 'Non-Vegetarian'],
]

function FoodMenu({ bundles, guests, selectedIds, defaultBundleId, allowance, onToggle }) {
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  if (!bundles.length) return <p>No meal bundles are available for this package.</p>

  const visible = bundles.filter((item) => filter === 'all' || item.dietary === filter)

  return (
    <>
      <p>Select one or more meal bundles. Each bundle is priced for all guests.</p>
      {allowance > 0 && <p>Your package includes a shared meal allowance of {formatPaise(allowance)} per guest.</p>}
      <div className="event-builder-meal-filters" role="group" aria-label="Meal category">
        {mealFilters.map(([value, label]) => (
          <button key={value} type="button" className="event-builder-secondary event-builder-meal-filter"
            aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>
      {!visible.length && (
        <p>No {filter === 'vegetarian' ? 'vegetarian' : 'non-vegetarian'} meal bundles are available for this package.</p>
      )}
      <div className="event-builder-meals">
        {visible.map((item) => {
          const eligible = bundleCompatible(item, guests)
          const priced = validPaise(item.pricePaise)
          const isSelected = selectedIds.includes(item.id)
          const isExpanded = expandedId === item.id
          const dishesId = `meal-dishes-${item.id}`
          return (
            <article className="event-builder-meal" key={item.id} data-selected={isSelected}>
              <div className="event-builder-meal-main">
                {item.image && <img src={resolveMediaUrl(item.image)} alt="" loading="lazy" />}
                <div>
                  <h4>{item.name}</h4>
                  <p>{foodPreferences[item.dietary]} · {priced ? `${formatPaise(item.pricePaise)} per guest` : 'Price on request'}</p>
                  {item.minimumGuests > 1 && <p>Minimum {item.minimumGuests} guests</p>}
                  {item.id === defaultBundleId && <p>Package default meal</p>}
                </div>
              </div>
              <div className="event-builder-meal-actions">
                <button type="button" className="event-builder-text-button" aria-expanded={isExpanded}
                  aria-controls={dishesId} onClick={() => setExpandedId(isExpanded ? null : item.id)}>
                  View Included Dishes<span className="sr-only"> for {item.name}</span>
                </button>
                <button className="event-builder-secondary" type="button" disabled={!eligible && !isSelected} aria-pressed={isSelected}
                  onClick={() => onToggle(item.id)}>
                  {isSelected ? 'Selected' : 'Select Meal'}<span className="sr-only"> {item.name}</span>
                </button>
              </div>
              <div className="event-builder-meal-dishes" id={dishesId} data-open={isExpanded}
                inert={!isExpanded ? '' : undefined}>
                <div><BundleDishes bundle={item} /></div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function ServiceOption({ group, index, counter, plan, options, rate, choice, onChange }) {
  const [expanded, setExpanded] = useState(false)
  const level = plan.levels[group.id]
  const enabled = Boolean(level || choice.enabled)
  const buffetChoice = group.id === 'buffet' && level !== 'Premium'
  const detailsId = `customization-options-${group.id}`
  const choices = options.filter((option) => option.group === group.id && !(level === 'Premium' && option.isUpgrade))
  const canCustomize = !level || buffetChoice || choices.length > 0
  const photo = counter && (choices.find((option) => option.image)?.image || counterPhotos[index])
  const status = level
    ? `Included in your package${level === 'Included' ? '' : ` · ${level}`}`
    : choice.enabled ? 'Selected · Optional add-on' : 'Optional add-on'

  function openOptions() {
    if (!enabled) {
      onChange({ ...choice, enabled: true })
      setExpanded(true)
    } else {
      setExpanded(!expanded)
    }
  }

  return (
    <article className="event-builder-service">
      <div className="event-builder-service-main">
        {photo && <img src={resolveMediaUrl(photo)} alt="" loading="lazy" />}
        <div>
          <h4>{group.name}</h4>
          <p className="event-builder-status">{status}</p>
          {!level && rate && <p>Base rate · {formatPaise(rate.pricePaise)} {priceUnits[rate.unit]}</p>}
          {group.description && <p>{group.description}</p>}
        </div>
        {canCustomize && <button type="button" className="event-builder-secondary" onClick={openOptions}
          aria-expanded={enabled && expanded} aria-controls={detailsId}>
          {!enabled ? 'Add' : expanded ? 'Hide options' : 'Customize'}
          <span className="sr-only"> {group.name}</span>
        </button>}
      </div>
      {canCustomize && <div className="event-builder-service-options" id={detailsId} data-open={enabled && expanded} inert={!enabled || !expanded ? '' : undefined}>
        <div>
          {buffetChoice && (
            <fieldset className="event-builder-fieldset">
              <legend>Buffet setup preference</legend>
              <div className="event-builder-choice-row">
                {buffetTiers.map((tier) => (
                  <label className="event-builder-choice" key={tier}>
                    <input type="radio" name="buffet-tier" checked={(choice.tier || level) === tier}
                      onChange={() => onChange({ ...choice, tier })} />
                    {tier} buffet{tier === 'Premium' && rate && (
                      ` · ${formatPaise(rate.premiumPaise - (level === 'Standard' ? rate.pricePaise : 0))} ${priceUnits[rate.unit]}`
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {choices.length ? (
            <fieldset className="event-builder-fieldset">
              <legend>Available options</legend>
              <div className="event-builder-choice-row">
                {choices.map((item) => (
                  <div className="event-builder-priced-option" key={item.id}>
                    <label className="event-builder-choice">
                      <input type="checkbox" checked={choice.optionIds.includes(item.id)} onChange={(event) => {
                        const optionIds = event.target.checked ? [...choice.optionIds, item.id] : choice.optionIds.filter((id) => id !== item.id)
                        onChange({ ...choice, optionIds, quantities: Object.fromEntries(Object.entries(choice.quantities || {}).filter(([id]) => optionIds.includes(id))) })
                      }} />
                      <span>{item.name}{level && item.isUpgrade ? ' (Upgrade)' : ''}
                        <small>{level && !item.isUpgrade ? 'Included' : validPaise(level ? item.upgradePaise : item.pricePaise)
                          ? `${formatPaise(level ? item.upgradePaise : item.pricePaise)} ${priceUnits[item.unit || 'per-event']}` : 'Price on request'}</small></span>
                    </label>
                    {choice.optionIds.includes(item.id) && ['per-unit', 'per-staff', 'per-counter'].includes(item.unit) && (!level || item.isUpgrade) && (
                      <TextField label={`${item.name} quantity`} type="number" min="1" max={maxQuantity} required
                        value={choice.quantities?.[item.id] ?? 1} onChange={(event) => onChange({
                          ...choice, quantities: { ...choice.quantities, [item.id]: event.target.value === '' ? '' : Number(event.target.value) },
                        })} />
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ) : !buffetChoice && <p>Share any preferences in the requirements field below.</p>}
          {!level && <button type="button" className="event-builder-text-button" onClick={() => {
            onChange(emptyChoice)
            setExpanded(false)
          }}>Remove {group.name}</button>}
        </div>
      </div>}
    </article>
  )
}

function serviceLines(items) {
  return items.map(({ name, level, items: options, included }) => [
    name,
    level && level !== 'Included' ? `(${level})` : '',
    typeof included === 'boolean' ? included ? '(Included)' : '(Optional add-on)' : '',
    options.length ? `· ${options.map((item) => item.name).join(', ')}` : '',
  ].filter(Boolean).join(' '))
}

function SummaryLines({ values }) {
  const lines = values.filter(Boolean)
  return lines.length ? <ul className="event-builder-summary-lines">{lines.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>None selected</p>
}

function Review({ state, eventName, plan, selections, navigate, meals, quotation }) {
  const { included, addOns, upgrades, counters } = selections
  const outsideCounters = (items) => items.filter(({ id }) => !id.endsWith('-counter'))
  const sections = [
    ['Event information', 0, [eventName, `${state.guestCount} guests`, state.eventDate, state.location, state.servingTime, state.eventNotes]],
    ['Selected package', 1, [plan.name]],
    ['Food menu', 2, meals.flatMap(({ name, dishes }) => [name, ...dishes.map((dish) => dish.name)])],
    ['Included services', 3, serviceLines(outsideCounters(included))],
    ['Additional services and upgrades', 3, [...serviceLines(outsideCounters(addOns)), ...serviceLines(upgrades), state.staffNotes, state.serviceNotes]],
    ['Counter preferences', 4, [...serviceLines(counters), state.counterNotes]],
  ]
  return (
    <>
      {sections.map(([heading, step, values]) => (
        <section className="event-builder-review" key={heading}>
          <div><h4>{heading}</h4>{navigate && <button type="button" className="event-builder-text-button" onClick={() => navigate(step)}>Edit<span className="sr-only"> {heading}</span></button>}</div>
          <SummaryLines values={values} />
        </section>
      ))}
      <div className="event-builder-pricing">
        {navigate && <strong>Estimated quotation</strong>}
        <EventQuoteSummary quotation={quotation} itemized={!navigate} />
      </div>
    </>
  )
}

function EnquiryPrintout({ enquiry }) {
  const { id, contact, ...review } = enquiry
  return createPortal(
    <article className="event-enquiry-printout">
      <header>
        <p>Masha Catering &amp; Events</p>
        <h1>Event Customization Summary</h1>
        <p>Enquiry reference {id}</p>
      </header>
      <section className="event-builder-review">
        <h4>Contact details</h4>
        <SummaryLines values={[contact.name, contact.phone, contact.email, `Preferred contact method: ${contact.contactMethod}`, contact.instructions]} />
      </section>
      <Review {...review} />
      <p>Estimates may include demo prices. Final pricing is confirmed by the catering team.</p>
    </article>,
    document.body,
  )
}

function LiveSummary({ state, eventName, plan, selections, meals, quotation }) {
  const summary = useRef(null)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px)')
    const setDefault = () => { if (summary.current) summary.current.open = media.matches }
    setDefault()
    media.addEventListener('change', setDefault)
    return () => media.removeEventListener('change', setDefault)
  }, [])

  const additional = selections.addOns.length + selections.upgrades.length
  return (
    <aside className="event-builder-summary" aria-label="Live event summary">
      <details ref={summary}>
        <summary>Event summary <ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="event-builder-summary-body">
          <dl>
            <dt>Event</dt><dd>{eventName || 'Not selected'}</dd>
            <dt>Guests</dt><dd>{state.guestCount || '—'}</dd>
            <dt>Date</dt><dd>{state.eventDate || '—'}</dd>
            <dt>Package</dt><dd>{plan?.name || 'Not selected'}</dd>
            <dt>Food menu</dt><dd>{meals.map(({ name }) => name).join(', ') || 'None selected'}</dd>
            <dt>Additional services</dt><dd>{additional}</dd>
            <dt>Counters</dt><dd>{selections.counters.map(({ name }) => name).join(', ') || 'None selected'}</dd>
          </dl>
          <EventQuoteSummary quotation={quotation} />
          <details className="event-builder-summary-detail">
            <summary>View selections <ChevronDown size={14} aria-hidden="true" /></summary>
            <h4>Included dishes</h4><SummaryLines values={meals.flatMap(({ dishes }) => dishes.map(({ name }) => name))} />
            <h4>Included services</h4><SummaryLines values={[plan?.menu, ...serviceLines(selections.included)]} />
            <h4>Additional services and upgrades</h4><SummaryLines values={serviceLines([...selections.addOns, ...selections.upgrades])} />
          </details>
        </div>
      </details>
    </aside>
  )
}

export default function CustomizationPage() {
  const { search, key } = useLocation()
  const query = new URLSearchParams(search)
  const requestedPackage = query.get('package')
  const requestedMeal = query.get('meal')
  const [state, setState] = useState(() => initialPlan(requestedPackage, requestedMeal, key))
  const [catalog, setCatalog] = useState(emptyCatalog)
  const [catalogStatus, setCatalogStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  const [revisedQuote, setRevisedQuote] = useState(null)
  const [notice, setNotice] = useState('')
  const [contact, setContact] = useState({ name: '', phone: '', email: '', contactMethod: 'Phone', instructions: '' })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const submission = useRef(false)
  const lastEntry = useRef(key)
  const stepHeading = useRef(null)
  const focusStep = useRef(false)

  useEffect(() => {
    if (lastEntry.current === key) return
    lastEntry.current = key
    if (requestedMeal || defaultPackages.some(({ slug }) => slug === requestedPackage)) {
      setState((previous) => ({
        ...previous, packageId: requestedPackage || previous.packageId, step: 0, reached: 0, entryKey: key,
        ...(requestedMeal ? { bundleIds: [requestedMeal] } : {}),
      }))
      setError('')
      setNotice('')
      setSuccess(null)
    }
  }, [key, requestedPackage, requestedMeal])

  useEffect(() => {
    let active = true
    apiRequest('/public/customization').then((data) => {
      if (!active) return
      setCatalog(data)
      setCatalogStatus('ready')
      setRevisedQuote(null)
    }).catch(() => { if (active) setCatalogStatus('error') })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    if (success) return
    try { sessionStorage.setItem(draftKey, JSON.stringify(state)) } catch { /* Storage may be unavailable. */ }
  }, [state, success])

  useEffect(() => {
    if (!focusStep.current) return
    focusStep.current = false
    stepHeading.current?.focus()
  }, [state.step, success])

  const packagePlans = catalog.packagePlans || defaultPackages
  const plans = [...packagePlans, buildYourOwn]
  const plan = plans.find(({ slug }) => slug === state.packageId)
  const eventName = eventTypes.find(({ id }) => id === state.eventTypeId)?.name
  const availablePlan = plan && (plan === buildYourOwn || catalog.packageIds.includes(plan.slug))
  const guests = Number(state.guestCount)
  const rates = catalog.packagePricing?.[state.packageId] || {}
  const bundles = getPackageBundles(catalog, state.packageId)
  const defaultMeal = getMealBundle(catalog, state.packageId, '', guests)
  const selectedIds = state.bundleIds?.filter((id) => bundles.some((bundle) => bundle.id === id))
    ?? (defaultMeal ? [defaultMeal.id] : [])
  const meals = selectedIds.map((id) => getMealBundle(catalog, state.packageId, id, guests)).filter(Boolean)
  const selectionError = rates.minimumGuests > guests ? `This package requires at least ${rates.minimumGuests} guests.`
    : !meals.length || meals.length !== selectedIds.length ? 'Select meal bundles available for your package and guest count.' : ''
  const choices = Object.fromEntries(Object.entries(state.choices).map(([id, choice]) => {
    const options = catalog.options.filter((item) => item.group === id && choice.optionIds.includes(item.id)
      && !(plan?.levels[id] === 'Premium' && item.isUpgrade))
    const quantities = Object.fromEntries(options.filter(({ id: optionId, unit }) => (
      Object.hasOwn(choice.quantities || {}, optionId) && ['per-counter', 'per-staff', 'per-unit'].includes(unit)
    )).map(({ id: optionId }) => [optionId, choice.quantities[optionId]]))
    return [id, {
      enabled: choice.enabled, tier: plan?.levels[id] === 'Premium' ? undefined : choice.tier,
      optionIds: options.map(({ id: optionId }) => optionId), quantities,
    }]
  }))
  const activeChoices = Object.fromEntries(Object.entries(choices).filter(([id, choice]) => choice.enabled || plan?.levels[id]))
  const selections = describeSelections(availablePlan ? plan : null, activeChoices, catalog.options)

  const quotation = revisedQuote || (availablePlan && guests > 0 && calculateEventQuote({
    catalog, plan, guests, bundles: meals, choices: activeChoices,
  }))

  function change(values) {
    setState((previous) => ({ ...previous, ...values }))
    setError('')
  }

  function navigate(step) {
    if (step !== state.step) focusStep.current = true
    setState((previous) => ({ ...previous, step, reached: Math.max(previous.reached, step) }))
    setError('')
    setNotice('')
  }

  function selectPackage(packageId) {
    const next = plans.find(({ slug }) => slug === packageId)
    const revised = Object.fromEntries(Object.entries(choices).map(([id, choice]) => [id, {
      ...choice,
      enabled: next.levels[id] ? false : choice.enabled,
      tier: next.levels[id] === 'Premium' ? undefined : choice.tier,
      optionIds: next.levels[id] === 'Premium'
        ? choice.optionIds.filter((optionId) => !catalog.options.find(({ id: itemId }) => itemId === optionId)?.isUpgrade)
        : choice.optionIds,
    }]))
    const eligibleIds = new Set(getPackageBundles(catalog, packageId).map(({ id }) => id))
    const keptIds = state.bundleIds?.filter((id) => eligibleIds.has(id))
    change({ packageId, choices: revised, bundleIds: keptIds?.length ? keptIds : null })
    if (plan && plan.slug !== packageId) {
      const lost = [...serviceGroups, ...counterGroups].filter(({ id }) => plan.levels[id] && !next.levels[id])
      const serviceNotice = lost.length
        ? `Now optional: ${lost.map(({ name }) => name).join(', ')}. Re-add any you want to keep.`
        : 'Package inclusions updated. Any upgrades already covered by the new package were removed.'
      setNotice(keptIds && keptIds.length < state.bundleIds.length ? `${serviceNotice} Some selected bundles are unavailable with the new package.` : serviceNotice)
    } else {
      setNotice('')
    }
  }

  function advance(event) {
    event.preventDefault()
    const message = state.step === 0 ? eventError(state)
      : state.step === 1 && !availablePlan ? 'Choose an available package or Build Your Own Event.'
        : state.step === 1 && rates.minimumGuests > guests ? selectionError
          : state.step === 2 ? selectionError : ''
    if (message) setError(message)
    else navigate(state.step + 1)
  }

  async function submit(event) {
    event.preventDefault()
    if (submission.current || success) return
    const validation = eventError(state)
    if (validation) {
      navigate(0)
      setError(validation)
      return
    }
    if (!availablePlan) {
      navigate(1)
      setError('Choose an available package before submitting.')
      return
    }
    if (catalogStatus !== 'ready') {
      setError('The available selections could not be verified. Reload the catalog and try again.')
      return
    }
    if (selectionError) { navigate(rates.minimumGuests > guests ? 1 : 2); setError(selectionError); return }
    if (quotation?.overflow) { setError('Reduce the selected quantities before requesting an estimate.'); return }
    if (Object.values(activeChoices).some(({ quantities }) => Object.values(quantities).some((value) => (
      !Number.isInteger(value) || value < 1 || value > maxQuantity
    )))) { setError('Review your service quantities before submitting.'); return }
    if (Object.entries(choices).some(([id, choice]) => state.choices[id].optionIds.length !== choice.optionIds.length)) {
      change({ choices })
      setError('Some selections are no longer available and were removed. Review your updated plan before submitting.')
      return
    }
    const rawPhone = contact.phone.replace(/[\s()-]/g, '')
    const phone = /^\d{10}$/.test(rawPhone) ? `+91${rawPhone}` : rawPhone
    if (contact.name.trim().length < 2 || !/^\+?\d{7,15}$/.test(phone) || (contact.contactMethod === 'Email' && !contact.email.trim())) {
      setError('Enter your name and a valid mobile number. Include your email if you prefer email contact.')
      return
    }

    submission.current = true
    setSubmitting(true)
    setError('')
    try {
      const receipt = await apiRequest('/public/enquiries', {
        method: 'POST',
        body: {
          name: contact.name.trim(), phone, email: contact.email.trim(), eventType: eventName,
          eventDate: state.eventDate, guestCount: Number(state.guestCount), source: 'customization',
          customization: {
            eventTypeId: state.eventTypeId, packageId: plan.slug, location: state.location,
            servingTime: state.servingTime, choices: activeChoices,
            bundleIds: meals.map(({ id }) => id),
            quoteVersion: quoteFingerprint(quotation),
            contactMethod: contact.contactMethod, eventNotes: state.eventNotes, foodNotes: state.foodNotes,
            staffNotes: state.staffNotes, serviceNotes: state.serviceNotes, counterNotes: state.counterNotes,
            instructions: contact.instructions,
          },
        },
      })
      try { sessionStorage.removeItem(draftKey) } catch { /* Storage may be unavailable. */ }
      setContact({ name: '', phone: '', email: '', contactMethod: 'Phone', instructions: '' })
      focusStep.current = true
      setSuccess({ id: receipt.id, contact: { ...contact, phone }, state, eventName, plan, selections, meals, quotation })
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your enquiry. Please try again.')
      if (requestError.status === 409 && requestError.details?.quotation) {
        navigate(5)
        setError(requestError.message)
        setRevisedQuote(requestError.details.quotation)
        setCatalogStatus('loading')
        setAttempt((previous) => previous + 1)
      } else if (requestError.status === 422) setAttempt((previous) => previous + 1)
    } finally {
      submission.current = false
      setSubmitting(false)
    }
  }

  const updateField = (field) => (event) => change({ [field]: event.target.value })
  const updateContact = (field) => (event) => {
    setContact({ ...contact, [field]: event.target.value })
    setError('')
  }

  function renderStep() {
    switch (state.step) {
      case 0:
        return (
          <>
            <fieldset className="event-builder-fieldset">
              <legend className="sr-only">Event type</legend>
              <div className="event-builder-event-types">
                {eventTypes.map(({ id, name }, index) => {
                  const Icon = eventIcons[index]
                  return (
                    <label className="event-builder-choice" key={id}>
                      <input name="event-type" type="radio" checked={state.eventTypeId === id} onChange={() => change({ eventTypeId: id })} />
                      <Icon size={19} aria-hidden="true" />{name}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <div className="event-builder-form-grid">
              <TextField label="Expected guests" type="number" min="1" max="100000" step="1" required value={state.guestCount} onChange={updateField('guestCount')} />
              <TextField label="Event date" type="date" min={today()} required value={state.eventDate} onChange={updateField('eventDate')} />
              <TextField label="Event location or venue" required maxLength={180} value={state.location} onChange={updateField('location')} />
              <TextField label="Preferred serving time" type="time" required value={state.servingTime} onChange={updateField('servingTime')} />
              <TextField label="Additional event requirements (optional)" wide multiline rows={2} maxLength={1000} value={state.eventNotes} onChange={updateField('eventNotes')} />
            </div>
          </>
        )
      case 1:
        return (
          <fieldset className="event-builder-fieldset">
            <legend className="sr-only">Package</legend>
            <div className="event-builder-packages">
              {packagePlans.map((item) => (
                <label className="event-builder-choice" key={item.slug}>
                  <input name="event-package" type="radio" disabled={!catalog.packageIds.includes(item.slug)}
                    checked={state.packageId === item.slug} onChange={() => selectPackage(item.slug)} />
                  <span><strong>{item.name}</strong>
                    <small>{catalog.packageIds.includes(item.slug) ? item.menu : 'Currently unavailable'}</small>
                    <small>{packagePriceParts(catalog.packagePricing?.[item.slug]).join(' + ') || 'Price on request'}</small>
                  </span>
                </label>
              ))}
            </div>
            <label className="event-builder-build-own">
              <input name="event-package" type="radio" checked={state.packageId === buildYourOwn.slug} onChange={() => selectPackage(buildYourOwn.slug)} />
              Build Your Own Event
            </label>
            {availablePlan && plan !== buildYourOwn && <div className="event-builder-package-details">
              <h4>Included services</h4><SummaryLines values={plan.inclusions} />
              {plan.addOns.length > 0 && <><h4>Optional add-ons</h4><SummaryLines values={plan.addOns} /></>}
            </div>}
          </fieldset>
        )
      case 2:
        return catalogStatus === 'ready' && (
          <FoodMenu bundles={bundles} guests={guests} selectedIds={selectedIds} defaultBundleId={rates.defaultBundleId}
            allowance={mealAllowancePerGuest(catalog, plan?.slug)} onToggle={(id) => change({
              bundleIds: selectedIds.includes(id) ? selectedIds.filter((selected) => selected !== id) : [...selectedIds, id],
            })} />
        )
      case 3:
      case 4: {
        const counter = state.step === 4
        return (
          <>
            <div className="event-builder-service-list">
              {(counter ? counterGroups : serviceGroups).map((group, index) => (
                <ServiceOption key={group.id} group={group} index={index} counter={counter} plan={plan ?? buildYourOwn}
                  choice={choices[group.id] ?? emptyChoice} options={catalog.options} rate={catalog.groupRates?.[group.id]}
                  onChange={(choice) => change({ choices: { ...state.choices, [group.id]: choice } })} />
              ))}
            </div>
            {!counter && <TextField label="Additional catering staff requirements (optional)" multiline rows={2}
              maxLength={1000} value={state.staffNotes} onChange={updateField('staffNotes')} />}
            <TextField label={counter ? 'Counter or item requests (optional)' : 'Service, upgrade or replacement requests (optional)'}
              multiline rows={2} maxLength={1000} value={counter ? state.counterNotes : state.serviceNotes}
              onChange={updateField(counter ? 'counterNotes' : 'serviceNotes')} />
          </>
        )
      }
      case 5:
        return <Review state={state} eventName={eventName} plan={plan ?? buildYourOwn} selections={selections} navigate={navigate} meals={meals} quotation={quotation} />
      case 6:
        return (
          <div className="event-builder-form-grid">
            <TextField label="Customer name" autoComplete="name" required maxLength={120} value={contact.name} onChange={updateContact('name')} />
            <TextField label="Mobile number" type="tel" autoComplete="tel" required maxLength={24} value={contact.phone} onChange={updateContact('phone')} />
            <TextField label={contact.contactMethod === 'Email' ? 'Email address' : 'Email address (optional)'} type="email" autoComplete="email"
              required={contact.contactMethod === 'Email'} maxLength={254} value={contact.email} onChange={updateContact('email')} />
            <label className="event-builder-field">
              <span>Preferred contact method</span>
              <select value={contact.contactMethod} onChange={updateContact('contactMethod')}>
                <option>Phone</option><option>Email</option><option>WhatsApp</option>
              </select>
            </label>
            <TextField label="Special instructions (optional)" wide multiline rows={3} maxLength={1000}
              value={contact.instructions} onChange={updateContact('instructions')} />
          </div>
        )
      default:
        return null
    }
  }

  return (
    <section className="event-builder" id="customization" tabIndex={-1} aria-labelledby="customization-title">
      <div className="event-builder-layout">
        <header className="event-builder-header">
          <h2 id="customization-title">Customize Your Event</h2>
        </header>
        {success ? (
          <div className="event-builder-success">
            <Check size={26} aria-hidden="true" />
            <h3 ref={stepHeading} tabIndex={-1}>Enquiry received</h3>
            <p role="status">{successMessage}</p>
            <button type="button" className="event-builder-primary" onClick={() => window.print()}>Save summary as PDF</button>
            <EnquiryPrintout enquiry={success} />
          </div>
        ) : (
          <>
            <ol className="event-builder-progress" aria-label="Customization progress">
              {steps.map(([label], index) => (
                <li key={label} data-complete={index < state.reached && index !== state.step}>
                  <button type="button" disabled={submitting || index > state.reached} onClick={() => navigate(index)}
                    aria-current={index === state.step ? 'step' : undefined}>
                    <span>{index + 1}</span><small>{label}</small>
                  </button>
                </li>
              ))}
            </ol>
            <div className="event-builder-columns">
              <LiveSummary state={state} eventName={eventName} plan={plan} selections={selections} meals={meals} quotation={quotation} />
              <form className="event-builder-panel" onSubmit={state.step === 6 ? submit : advance}>
                <div className="event-builder-step" key={state.step}>
                  <h3 ref={stepHeading} tabIndex={-1}>{steps[state.step][1]}</h3>
                  {catalogStatus === 'error' && (
                    <p className="event-builder-alert" role="status">
                      The menu and service options could not be loaded.{' '}
                      <button className="event-builder-text-button" type="button" onClick={() => {
                        setCatalogStatus('loading')
                        setAttempt((previous) => previous + 1)
                      }}>Retry catalog</button>
                    </p>
                  )}
                  {catalogStatus === 'loading' && <p role="status">Loading menu and service options…</p>}
                  {renderStep()}
                  {notice && <p className="event-builder-caption" role="status">{notice}</p>}
                  {error && <p className="event-builder-alert" role="alert">{error}</p>}
                </div>
                <div className="event-builder-actions">
                  {state.step > 0 && <button type="button" className="event-builder-secondary" disabled={submitting} onClick={() => navigate(state.step - 1)}>Back</button>}
                  <button type="submit" className="event-builder-primary" disabled={submitting || (state.step === 6 && catalogStatus !== 'ready')}>
                    {submitting ? 'Sending enquiry…' : state.step === 6 ? 'Request a Quote' : 'Continue'}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
