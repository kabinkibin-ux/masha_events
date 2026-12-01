import { useEffect, useMemo, useReducer, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react'
import {
  additionalServices as defaultAdditionalServices,
  cateringOptions as defaultCateringOptions,
  eventTypes as defaultEventTypes,
  foodCategories,
  foodItems as defaultFoodItems,
} from '../data/customizationData.js'
import { pricingTypes } from '../data/customizationPricingTypes.js'
import { calculateCustomizationTotals, calculateLineTotal, getApplicableGuestCount } from '../services/customizationPricing.js'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'
import './CustomizationPage.css'

const steps = [
  { number: 1, label: 'Event type', title: 'What are you celebrating?' },
  { number: 2, label: 'Details', title: 'Tell us about your event' },
  { number: 3, label: 'Menu', title: 'Choose your menu' },
  { number: 4, label: 'Catering', title: 'Choose catering services' },
  { number: 5, label: 'Add-ons', title: 'Add the finishing touches' },
  { number: 6, label: 'Review', title: 'Review your event plan' },
]

const selectionGroups = {
  food: { catalog: defaultFoodItems, stateKey: 'foodSelections' },
  catering: { catalog: defaultCateringOptions, stateKey: 'cateringSelections' },
  additional: { catalog: defaultAdditionalServices, stateKey: 'additionalSelections' },
}

function createInitialState() {
  return {
    currentStep: 1,
    eventTypeId: '',
    requirements: {
      eventDate: '',
      location: '',
      guestCount: '100',
      mealTime: 'evening',
      menuPreference: 'vegetarian',
      vegetarianGuests: '100',
      nonVegetarianGuests: '0',
      notes: '',
    },
    foodCategory: 'all',
    foodSearch: '',
    foodSelections: {},
    cateringSelections: {},
    additionalSelections: {},
  }
}

function customizationReducer(state, action) {
  switch (action.type) {
    case 'GO_TO_STEP':
      return { ...state, currentStep: action.step }
    case 'SELECT_EVENT':
      return { ...state, eventTypeId: action.eventTypeId }
    case 'SET_REQUIREMENT': {
      const requirements = { ...state.requirements, [action.key]: action.value }
      if (action.key === 'guestCount' && requirements.menuPreference !== 'mixed') {
        requirements.vegetarianGuests = requirements.menuPreference === 'vegetarian' ? action.value : '0'
        requirements.nonVegetarianGuests = requirements.menuPreference === 'vegetarian' ? '0' : action.value
      }
      return { ...state, requirements }
    }
    case 'SET_MENU_PREFERENCE': {
      const guestCount = String(Math.max(0, Number(state.requirements.guestCount) || 0))
      const halfGuests = Math.floor(Number(guestCount) / 2)
      const requirements = {
        ...state.requirements,
        menuPreference: action.value,
        vegetarianGuests: action.value === 'vegetarian'
          ? guestCount
          : action.value === 'non-vegetarian'
            ? '0'
            : String(halfGuests),
        nonVegetarianGuests: action.value === 'vegetarian'
          ? '0'
          : action.value === 'non-vegetarian'
            ? guestCount
            : String(Number(guestCount) - halfGuests),
      }
      let foodSelections = state.foodSelections
      let foodCategory = state.foodCategory
      const activeFoodCatalog = action.foodCatalog || defaultFoodItems
      if (action.value === 'vegetarian') {
        foodSelections = Object.fromEntries(
          Object.entries(foodSelections).filter(([id]) => (
            activeFoodCatalog.find((item) => item.id === id)?.dietary !== 'non-vegetarian'
          )),
        )
        if (foodCategory === 'non-vegetarian-mains') {
          foodCategory = 'all'
        }
      }
      return { ...state, requirements, foodSelections, foodCategory }
    }
    case 'SET_FOOD_FILTER':
      return { ...state, [action.key]: action.value }
    case 'TOGGLE_SELECTION': {
      const group = selectionGroups[action.group]
      if (!group) return state
      const existing = state[group.stateKey]
      if (existing[action.itemId]) {
        const nextSelections = { ...existing }
        delete nextSelections[action.itemId]
        return { ...state, [group.stateKey]: nextSelections }
      }

      const activeCatalog = action.catalog || group.catalog
      const item = activeCatalog.find((option) => option.id === action.itemId)
      if (!item || !item.isAvailable) return state
      return {
        ...state,
        [group.stateKey]: {
          ...existing,
          [action.itemId]: {
            quantity: item.defaultQuantity ?? 1,
            hours: item.defaultHours ?? 1,
          },
        },
      }
    }
    case 'SET_SELECTION_VALUE': {
      const group = selectionGroups[action.group]
      const current = group && state[group.stateKey][action.itemId]
      if (!group || !current) return state
      return {
        ...state,
        [group.stateKey]: {
          ...state[group.stateKey],
          [action.itemId]: { ...current, [action.key]: action.value },
        },
      }
    }
    case 'RESET':
      return createInitialState()
    default:
      return state
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function getPriceUnit(item) {
  if (item.pricingType === pricingTypes.QUOTE) return 'Price on request'
  if (item.pricingType === pricingTypes.FIXED) return `${formatCurrency(item.price)} / event`
  if (item.pricingType === pricingTypes.PER_HOUR) {
    return `${formatCurrency(item.price)} / ${item.unitLabel || 'hour'}`
  }
  if (item.pricingType === pricingTypes.PER_UNIT) {
    return `${formatCurrency(item.price)} / ${item.unitLabel || 'unit'}`
  }
  return `${formatCurrency(item.price)} / ${item.unitLabel || 'guest'}`
}

function getLineBasis(item, selection, requirements) {
  if (item.pricingType === pricingTypes.PER_PERSON) {
    const guests = getApplicableGuestCount(item, requirements)
    return `${formatCurrency(item.price)} × ${guests} guests`
  }
  if (item.pricingType === pricingTypes.PER_UNIT) {
    return `${formatCurrency(item.price)} × ${Number(selection.quantity) || 0} units`
  }
  if (item.pricingType === pricingTypes.PER_HOUR) {
    return `${formatCurrency(item.price)} × ${Number(selection.quantity) || 0} × ${Number(selection.hours) || 0} hrs`
  }
  if (item.pricingType === pricingTypes.FIXED) return 'Fixed event price'
  return 'Price to be confirmed'
}

function getTodayInputValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function QuantityControl({ label, value, onChange, min = 1, compact = false }) {
  return (
    <label className={`customization-quantity ${compact ? 'is-compact' : ''}`}>
      <span>{label}</span>
      <span className="customization-quantity-control">
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={Number(value) <= min}
          onClick={() => onChange(String(Math.max(min, (Number(value) || min) - 1)))}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <input
          type="number"
          min={min}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => {
            const parsed = Number(event.target.value)
            if (!event.target.value || !Number.isFinite(parsed) || parsed < min) {
              onChange(String(min))
            }
          }}
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => onChange(String((Number(value) || min) + 1))}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </span>
    </label>
  )
}

function OptionCard({ item, group, selection, onToggle, onSetValue }) {
  const selected = Boolean(selection)
  const isHourly = item.pricingType === pricingTypes.PER_HOUR
  const isUnit = item.pricingType === pricingTypes.PER_UNIT

  return (
    <article className={`customization-option-card ${selected ? 'is-selected' : ''}`}>
      <button
        type="button"
        className="customization-option-select"
        aria-pressed={selected}
        onClick={() => onToggle(group, item.id)}
      >
        {item.image && (
          <img className="customization-option-image" src={item.image} alt="" loading="lazy" />
        )}
        <span className="customization-option-copy">
          <span className="customization-option-name">{item.name}</span>
          <span className="customization-option-description">{item.description}</span>
          <span className="customization-option-price">
            {getPriceUnit(item)}
            {item.isSamplePrice && <small>sample</small>}
          </span>
          {item.isIllustrative && <span className="customization-provisional-tag">Illustrative option</span>}
        </span>
        <span className="customization-check" aria-hidden="true">
          {selected && <Check size={15} />}
        </span>
      </button>
      {selected && (isHourly || isUnit) && (
        <div className="customization-option-controls">
          <QuantityControl
            label={isHourly ? 'Staff' : 'Quantity'}
            value={selection.quantity}
            onChange={(value) => onSetValue(group, item.id, 'quantity', value)}
            compact
          />
          {isHourly && (
            <QuantityControl
              label="Hours"
              value={selection.hours}
              onChange={(value) => onSetValue(group, item.id, 'hours', value)}
              compact
            />
          )}
        </div>
      )}
    </article>
  )
}

function SelectionSummary({ title, group, catalog, selections, requirements, onRemove, onSetValue }) {
  const selectedItems = Object.entries(selections)
    .map(([id, selection]) => ({
      item: catalog.find((catalogItem) => catalogItem.id === id),
      selection,
    }))
    .filter(({ item }) => item)

  return (
    <section className="customization-summary-group">
      <h3>{title}</h3>
      {selectedItems.length === 0 ? (
        <p className="customization-summary-empty">Nothing selected yet.</p>
      ) : (
        <ul className="customization-summary-list">
          {selectedItems.map(({ item, selection }) => {
            const lineTotal = calculateLineTotal(item, selection, requirements)
            const supportsQuantity = item.pricingType === pricingTypes.PER_UNIT
              || item.pricingType === pricingTypes.PER_HOUR

            return (
              <li className="customization-summary-item" key={item.id}>
                <div className="customization-summary-item-main">
                  <div>
                    <strong>{item.name}</strong>
                    <span>{getLineBasis(item, selection, requirements)}</span>
                  </div>
                  <b>{lineTotal === null ? 'On request' : formatCurrency(lineTotal)}</b>
                </div>
                {supportsQuantity && (
                  <div className="customization-summary-controls">
                    <QuantityControl
                      label={item.pricingType === pricingTypes.PER_HOUR ? 'Staff' : 'Quantity'}
                      value={selection.quantity}
                      onChange={(value) => onSetValue(group, item.id, 'quantity', value)}
                      compact
                    />
                    {item.pricingType === pricingTypes.PER_HOUR && (
                      <QuantityControl
                        label="Hours"
                        value={selection.hours}
                        onChange={(value) => onSetValue(group, item.id, 'hours', value)}
                        compact
                      />
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="customization-remove-item"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemove(group, item.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function PriceSummary({ totals }) {
  return (
    <>
      <div className="customization-price-breakdown" aria-live="polite">
        <div><span>Menu estimate</span><strong>{formatCurrency(totals.foodSubtotal)}</strong></div>
        <div><span>Catering services</span><strong>{formatCurrency(totals.cateringSubtotal)}</strong></div>
        <div><span>Additional options</span><strong>{formatCurrency(totals.additionalSubtotal)}</strong></div>
      </div>
      <div className="customization-estimate-total">
        <span>Estimated total</span>
        <strong>{formatCurrency(totals.grandTotal)}</strong>
      </div>
      {totals.quoteItems.length > 0 && (
        <div className="customization-quote-note">
          <strong>Price to be confirmed</strong>
          <ul>
            {totals.quoteItems.map((item) => <li key={`${item.group}-${item.id}`}>{item.name}</li>)}
          </ul>
        </div>
      )}
      <p className="customization-price-disclaimer">
        Sample estimates only. Final availability and pricing must be confirmed. Taxes and discounts are not included.
      </p>
    </>
  )
}

function validateEventDetails(state) {
  const { requirements } = state
  const totalGuests = Number(requirements.guestCount)
  if (!requirements.guestCount || !Number.isFinite(totalGuests) || totalGuests < 1) {
    return 'Enter a guest count of at least one.'
  }
  if (!requirements.eventDate || requirements.eventDate < getTodayInputValue()) {
    return 'Choose today or a future event date.'
  }
  if (!requirements.location.trim()) return 'Enter the event location.'
  if (requirements.menuPreference === 'mixed') {
    const vegGuests = Number(requirements.vegetarianGuests)
    const nonVegGuests = Number(requirements.nonVegetarianGuests)
    if (!Number.isFinite(vegGuests) || !Number.isFinite(nonVegGuests) || vegGuests < 0 || nonVegGuests < 0) {
      return 'Guest counts cannot be negative.'
    }
    if (vegGuests + nonVegGuests !== totalGuests) {
      return 'Vegetarian and non-vegetarian guest counts must add up to your total guests.'
    }
  }
  return ''
}

function validateContact(contact) {
  const errors = {}
  const digits = contact.phone.replace(/\D/g, '')
  if (contact.name.trim().length < 2) errors.name = 'Enter your name.'
  if (digits.length < 10 || digits.length > 15) errors.phone = 'Enter a valid phone number.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) errors.email = 'Enter a valid email address.'
  return errors
}

export default function CustomizationPage() {
  const [state, dispatch] = useReducer(customizationReducer, undefined, createInitialState)
  const [catalogData, setCatalogData] = useState({
    eventTypes: defaultEventTypes,
    foodItems: defaultFoodItems,
    cateringOptions: defaultCateringOptions,
    additionalServices: defaultAdditionalServices,
  })
  const [stepError, setStepError] = useState('')
  const [contact, setContact] = useState({ name: '', phone: '', email: '' })
  const [contactErrors, setContactErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [previewReady, setPreviewReady] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest('/public/customization')
      .then((data) => {
        if (!active || !data) return
        const normalizeList = (list, fallback) => (
          Array.isArray(list) && list.length > 0
            ? list.map((item) => ({ ...item, image: resolveMediaUrl(item.image) }))
            : fallback
        )
        setCatalogData({
          eventTypes: normalizeList(data.eventTypes, defaultEventTypes),
          foodItems: normalizeList(data.foodItems, defaultFoodItems),
          cateringOptions: normalizeList(data.cateringOptions, defaultCateringOptions),
          additionalServices: normalizeList(data.additionalServices, defaultAdditionalServices),
        })
      })
      .catch(() => {
        // Keep default local options if API is unavailable
      })
    return () => { active = false }
  }, [])

  const { eventTypes, foodItems, cateringOptions, additionalServices } = catalogData

  const totals = useMemo(() => calculateCustomizationTotals({
    foodItems,
    foodSelections: state.foodSelections,
    cateringOptions,
    cateringSelections: state.cateringSelections,
    additionalServices,
    additionalSelections: state.additionalSelections,
    requirements: state.requirements,
  }), [
    foodItems,
    cateringOptions,
    additionalServices,
    state.foodSelections,
    state.cateringSelections,
    state.additionalSelections,
    state.requirements,
  ])
  const selectedEvent = eventTypes.find((eventType) => eventType.id === state.eventTypeId)
  const visibleFoodItems = useMemo(() => {
    const searchTerm = state.foodSearch.trim().toLowerCase()
    return foodItems.filter((item) => (
      item.isAvailable
      && (state.foodCategory === 'all' || item.category === state.foodCategory)
      && (state.requirements.menuPreference !== 'vegetarian' || item.dietary !== 'non-vegetarian')
      && (!searchTerm || `${item.name} ${item.description}`.toLowerCase().includes(searchTerm))
    ))
  }, [foodItems, state.foodCategory, state.foodSearch, state.requirements.menuPreference])

  const updateRequirement = (key, value) => {
    setStepError('')
    dispatch({ type: 'SET_REQUIREMENT', key, value })
  }
  const toggleSelection = (group, itemId) => {
    setStepError('')
    const catalogMap = {
      food: foodItems,
      catering: cateringOptions,
      additional: additionalServices,
    }
    dispatch({ type: 'TOGGLE_SELECTION', group, itemId, catalog: catalogMap[group] })
  }
  const setSelectionValue = (group, itemId, key, value) => {
    dispatch({ type: 'SET_SELECTION_VALUE', group, itemId, key, value })
  }
  const goToStep = (step) => {
    setStepError('')
    dispatch({ type: 'GO_TO_STEP', step })
  }

  const continueStep = () => {
    if (state.currentStep === 1 && !state.eventTypeId) {
      setStepError('Choose an event type to continue.')
      return
    }
    if (state.currentStep === 2) {
      const error = validateEventDetails(state)
      if (error) {
        setStepError(error)
        return
      }
    }
    if (state.currentStep === 3 && Object.keys(state.foodSelections).length === 0) {
      setStepError('Choose at least one menu item to continue.')
      return
    }
    setStepError('')
    goToStep(Math.min(6, state.currentStep + 1))
  }

  const removeSelection = (group, itemId) => {
    const catalogMap = { food: foodItems, catering: cateringOptions, additional: additionalServices }
    dispatch({ type: 'TOGGLE_SELECTION', group, itemId, catalog: catalogMap[group] })
  }

  const resetBuilder = () => {
    if (!window.confirm('Reset your event plan and clear all selections?')) return
    dispatch({ type: 'RESET' })
    setContact({ name: '', phone: '', email: '' })
    setContactErrors({})
    setSubmitError('')
    setPreviewReady(false)
    setStepError('')
  }

  const submitPreview = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    const errors = validateContact(contact)
    setContactErrors(errors)
    setSubmitError('')
    setPreviewReady(false)
    if (Object.keys(errors).length > 0) return

    const summarizeGroup = (label, catalog, selections) => {
      const names = Object.entries(selections)
        .map(([id, sel]) => {
          const item = catalog.find((entry) => entry.id === id)
          if (!item) return null
          if (item.pricingType === pricingTypes.PER_HOUR) return `${item.name} (${sel.quantity} x ${sel.hours} hrs)`
          if (item.pricingType === pricingTypes.PER_UNIT) return `${item.name} (x${sel.quantity})`
          return item.name
        })
        .filter(Boolean)
      return names.length ? `${label}: ${names.join(', ')}` : null
    }

    const reqLines = [
      `Location: ${state.requirements.location || 'Not entered'}`,
      `Meal Time: ${state.requirements.mealTime}`,
      `Menu Preference: ${
        state.requirements.menuPreference === 'mixed'
          ? `Mixed (${state.requirements.vegetarianGuests} veg, ${state.requirements.nonVegetarianGuests} non-veg)`
          : state.requirements.menuPreference
      }`,
      summarizeGroup('Menu Dishes', foodItems, state.foodSelections),
      summarizeGroup('Catering Services', cateringOptions, state.cateringSelections),
      summarizeGroup('Add-ons', additionalServices, state.additionalSelections),
      `Estimated Total: ${formatCurrency(totals.grandTotal)}`,
    ].filter(Boolean)

    const rawPhone = contact.phone.replace(/[\s()-]/g, '').trim()
    const payload = {
      name: contact.name.trim(),
      phone: rawPhone.startsWith('+') ? rawPhone : `+91${rawPhone.replace(/^0+/, '')}`,
      email: contact.email.trim(),
      eventType: selectedEvent?.name || 'Custom Event',
      eventDate: state.requirements.eventDate || getTodayInputValue(),
      guestCount: Math.max(1, Number(state.requirements.guestCount) || 1),
      requirements: reqLines.join('\n').slice(0, 2000),
      source: 'customization',
    }

    setIsSubmitting(true)
    try {
      await apiRequest('/public/enquiries', { method: 'POST', body: payload })
      setPreviewReady(true)
    } catch (requestError) {
      setSubmitError(requestError?.message || 'Unable to submit your enquiry. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateContact = (key, value) => {
    setContact((current) => ({ ...current, [key]: value }))
    setContactErrors((current) => ({ ...current, [key]: '' }))
    setPreviewReady(false)
  }

  const renderEventStep = () => (
    <div className="customization-event-grid">
      {eventTypes.map((eventType) => {
        const selected = eventType.id === state.eventTypeId
        return (
          <button
            type="button"
            className={`customization-event-card ${selected ? 'is-selected' : ''}`}
            aria-pressed={selected}
            key={eventType.id}
            onClick={() => {
              setStepError('')
              dispatch({ type: 'SELECT_EVENT', eventTypeId: eventType.id })
            }}
          >
            <img src={eventType.image} alt="" loading="lazy" />
            <span className="customization-event-card-copy">
              <strong>{eventType.name}</strong>
              <span>{eventType.description}</span>
            </span>
            <span className="customization-check" aria-hidden="true">
              {selected && <Check size={15} />}
            </span>
          </button>
        )
      })}
    </div>
  )

  const renderDetailsStep = () => (
    <div className="customization-form-grid">
      <label className="customization-field">
        <span><Users size={16} aria-hidden="true" /> Total guests</span>
        <input
          type="number"
          min="1"
          inputMode="numeric"
          value={state.requirements.guestCount}
          onChange={(event) => updateRequirement('guestCount', event.target.value)}
        />
      </label>
      <label className="customization-field">
        <span><CalendarDays size={16} aria-hidden="true" /> Event date</span>
        <input
          type="date"
          min={getTodayInputValue()}
          value={state.requirements.eventDate}
          onChange={(event) => updateRequirement('eventDate', event.target.value)}
        />
      </label>
      <label className="customization-field">
        <span><MapPin size={16} aria-hidden="true" /> Event location</span>
        <input
          type="text"
          value={state.requirements.location}
          onChange={(event) => updateRequirement('location', event.target.value)}
          placeholder="City or venue"
          maxLength={120}
        />
      </label>
      <label className="customization-field">
        <span><Clock3 size={16} aria-hidden="true" /> Meal time</span>
        <select
          value={state.requirements.mealTime}
          onChange={(event) => updateRequirement('mealTime', event.target.value)}
        >
          <option value="morning">Morning</option>
          <option value="lunch">Lunch</option>
          <option value="evening">Evening</option>
          <option value="dinner">Dinner</option>
        </select>
      </label>
      <fieldset className="customization-menu-preference">
        <legend>Menu preference</legend>
        <div className="customization-preference-options">
          {[
            { id: 'vegetarian', label: 'Vegetarian' },
            { id: 'non-vegetarian', label: 'Non-vegetarian' },
            { id: 'mixed', label: 'Mixed menu' },
          ].map((preference) => (
            <label key={preference.id} className={state.requirements.menuPreference === preference.id ? 'is-selected' : ''}>
              <input
                type="radio"
                name="menuPreference"
                value={preference.id}
                checked={state.requirements.menuPreference === preference.id}
                onChange={() => dispatch({ type: 'SET_MENU_PREFERENCE', value: preference.id, foodCatalog: foodItems })}
              />
              <span>{preference.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.requirements.menuPreference === 'mixed' && (
        <div className="customization-guest-split">
          <label className="customization-field">
            <span>Vegetarian guests</span>
            <input
              type="number"
              min="0"
              value={state.requirements.vegetarianGuests}
              onChange={(event) => updateRequirement('vegetarianGuests', event.target.value)}
            />
          </label>
          <label className="customization-field">
            <span>Non-vegetarian guests</span>
            <input
              type="number"
              min="0"
              value={state.requirements.nonVegetarianGuests}
              onChange={(event) => updateRequirement('nonVegetarianGuests', event.target.value)}
            />
          </label>
          <p>These two counts must equal your total number of guests.</p>
        </div>
      )}
    </div>
  )

  const renderMenuStep = () => (
    <>
      <div className="customization-menu-toolbar">
        <p>
          {state.requirements.menuPreference === 'mixed'
            ? 'Vegetarian and non-vegetarian dishes are priced using their respective guest counts.'
            : `Showing dishes for your ${state.requirements.menuPreference} preference.`}
        </p>
        <label className="customization-search">
          <span className="sr-only">Search menu options</span>
          <input
            type="search"
            value={state.foodSearch}
            onChange={(event) => dispatch({ type: 'SET_FOOD_FILTER', key: 'foodSearch', value: event.target.value })}
            placeholder="Search dishes"
          />
        </label>
      </div>
      <div className="customization-category-list" aria-label="Menu categories">
        {foodCategories
          .filter((category) => (
            state.requirements.menuPreference !== 'vegetarian' || category.id !== 'non-vegetarian-mains'
          ))
          .map((category) => (
          <button
            type="button"
            key={category.id}
            className={state.foodCategory === category.id ? 'is-active' : ''}
            aria-pressed={state.foodCategory === category.id}
            onClick={() => dispatch({ type: 'SET_FOOD_FILTER', key: 'foodCategory', value: category.id })}
          >
            {category.name}
          </button>
          ))}
      </div>
      {visibleFoodItems.length === 0 ? (
        <p className="customization-no-results">No matching dishes. Try another category or search.</p>
      ) : (
        <div className="customization-food-grid">
          {visibleFoodItems.map((item) => {
            const selected = Boolean(state.foodSelections[item.id])
            return (
              <button
                type="button"
                className={`customization-food-card ${selected ? 'is-selected' : ''}`}
                key={item.id}
                aria-pressed={selected}
                onClick={() => toggleSelection('food', item.id)}
              >
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
                />
                <span className="customization-food-copy">
                  <strong>{item.name}</strong>
                  <span>{item.description}</span>
                  <span className="customization-food-meta">
                    <span>{getPriceUnit(item)} <small>sample</small></span>
                    <span className={`customization-diet-tag is-${item.dietary}`}>
                      {item.dietary === 'all' ? 'All menus' : item.dietary === 'vegetarian' ? 'Vegetarian' : 'Non-veg'}
                    </span>
                  </span>
                </span>
                <span className="customization-check" aria-hidden="true">
                  {selected && <Check size={15} />}
                </span>
              </button>
            )
          })}
        </div>
      )}
      <p className="customization-step-hint">Menu items and prices are sample estimates for this preview.</p>
    </>
  )

  const renderServiceStep = (group, title, description, catalog, selections) => (
    <>
      <p className="customization-step-intro">{description}</p>
      <div className="customization-options-grid">
        {catalog.filter((item) => item.isAvailable).map((item) => (
          <OptionCard
            key={item.id}
            item={item}
            group={group}
            selection={selections[item.id]}
            onToggle={toggleSelection}
            onSetValue={setSelectionValue}
          />
        ))}
      </div>
      {group === 'additional' && (
        <p className="customization-provisional-note">
          These are illustrative options, not a confirmed Masha service list. Availability and final pricing need to be confirmed.
        </p>
      )}
      {group === 'catering' && (
        <p className="customization-step-hint">
          Sample prices only. These options are for preview purposes and are not connected to a live catalog.
        </p>
      )}
      <span className="sr-only">{title}</span>
    </>
  )

  const renderReviewStep = () => (
    <div className="customization-review">
      <div className="customization-review-details">
        <section>
          <div className="customization-review-section-heading">
            <h3>Event details</h3>
            <button type="button" onClick={() => goToStep(2)}>Edit</button>
          </div>
          <dl>
            <div><dt>Occasion</dt><dd>{selectedEvent?.name || 'Not selected'}</dd></div>
            <div><dt>Date</dt><dd>{state.requirements.eventDate || 'Not selected'}</dd></div>
            <div><dt>Location</dt><dd>{state.requirements.location || 'Not entered'}</dd></div>
            <div><dt>Guests</dt><dd>{state.requirements.guestCount || '0'}</dd></div>
            <div><dt>Meal time</dt><dd>{state.requirements.mealTime}</dd></div>
            <div>
              <dt>Menu preference</dt>
              <dd>
                {state.requirements.menuPreference === 'mixed'
                  ? `Mixed (${state.requirements.vegetarianGuests} vegetarian, ${state.requirements.nonVegetarianGuests} non-vegetarian)`
                  : state.requirements.menuPreference}
              </dd>
            </div>
          </dl>
        </section>
        <div className="customization-review-section-heading customization-menu-review-heading">
          <h3>Selected menu</h3>
          <button type="button" onClick={() => goToStep(3)}>Edit menu</button>
        </div>
        <SelectionSummary
          title="Menu"
          group="food"
          catalog={foodItems}
          selections={state.foodSelections}
          requirements={state.requirements}
          onRemove={removeSelection}
          onSetValue={setSelectionValue}
        />
        <div className="customization-review-section-heading customization-menu-review-heading">
          <h3>Catering &amp; additional options</h3>
          <button type="button" onClick={() => goToStep(4)}>Edit services</button>
        </div>
        <SelectionSummary
          title="Catering services"
          group="catering"
          catalog={cateringOptions}
          selections={state.cateringSelections}
          requirements={state.requirements}
          onRemove={removeSelection}
          onSetValue={setSelectionValue}
        />
        <SelectionSummary
          title="Additional options"
          group="additional"
          catalog={additionalServices}
          selections={state.additionalSelections}
          requirements={state.requirements}
          onRemove={removeSelection}
          onSetValue={setSelectionValue}
        />
      </div>
      <form className="customization-contact-form" onSubmit={submitPreview} noValidate>
        <h3>Submit your customization enquiry</h3>
        <p>Enter your contact details to send your custom event plan to the Masha team.</p>
        <label className="customization-field">
          <span>Your name</span>
          <input
            type="text"
            autoComplete="name"
            value={contact.name}
            onChange={(event) => updateContact('name', event.target.value)}
            aria-invalid={Boolean(contactErrors.name)}
            aria-describedby={contactErrors.name ? 'customization-name-error' : undefined}
          />
          {contactErrors.name && <small id="customization-name-error">{contactErrors.name}</small>}
        </label>
        <label className="customization-field">
          <span>Phone number</span>
          <input
            type="tel"
            autoComplete="tel"
            value={contact.phone}
            onChange={(event) => updateContact('phone', event.target.value)}
            aria-invalid={Boolean(contactErrors.phone)}
            aria-describedby={contactErrors.phone ? 'customization-phone-error' : undefined}
          />
          {contactErrors.phone && <small id="customization-phone-error">{contactErrors.phone}</small>}
        </label>
        <label className="customization-field">
          <span>Email address</span>
          <input
            type="email"
            autoComplete="email"
            value={contact.email}
            onChange={(event) => updateContact('email', event.target.value)}
            aria-invalid={Boolean(contactErrors.email)}
            aria-describedby={contactErrors.email ? 'customization-email-error' : undefined}
          />
          {contactErrors.email && <small id="customization-email-error">{contactErrors.email}</small>}
        </label>
        {submitError && <p className="customization-step-error" role="alert">{submitError}</p>}
        <button type="submit" className="customization-primary-button customization-preview-button" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting enquiry…' : 'Submit customization enquiry'} <ChevronRight size={17} aria-hidden="true" />
        </button>
        {previewReady && (
          <div className="customization-preview-confirmation" role="status">
            <Check size={18} aria-hidden="true" />
            <span>
              Enquiry submitted for {contact.name.trim()}. Our team will review your custom plan and contact you shortly.
            </span>
          </div>
        )}
      </form>
    </div>
  )

  const currentStep = steps[state.currentStep - 1]

  return (
    <section className="customization-page" aria-labelledby="customization-title">
      <header className="customization-hero">
        <p className="customization-eyebrow"><span aria-hidden="true" /> MAKE IT YOURS <span aria-hidden="true" /></p>
        <h1 id="customization-title">Create your celebration</h1>
        <p className="customization-hero-description">
          Build a menu and service plan that feels right for your event, one thoughtful choice at a time.
        </p>
        <div className="customization-hero-links">
          <span>Planning a little differently?</span>
          <Link to="/packages">Explore our set packages <ChevronRight size={15} aria-hidden="true" /></Link>
        </div>
      </header>

      <div className="customization-builder">
        <nav className="customization-progress" aria-label="Customization steps">
          {steps.map((step) => {
            const completed = step.number < state.currentStep
            const active = step.number === state.currentStep
            return (
              <button
                key={step.number}
                type="button"
                className={`${active ? 'is-active' : ''} ${completed ? 'is-complete' : ''}`}
                aria-current={active ? 'step' : undefined}
                aria-label={`Step ${step.number}: ${step.label}${completed ? ', completed' : ''}`}
                disabled={step.number >= state.currentStep}
                onClick={() => goToStep(step.number)}
              >
                <span className="customization-progress-number">
                  {completed ? <Check size={15} aria-hidden="true" /> : step.number}
                </span>
                <span>{step.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="customization-workspace">
          <div className="customization-main-column">
            <div className="customization-step-heading">
              <div>
                <span>STEP {state.currentStep} OF {steps.length}</span>
                <h2>{currentStep.title}</h2>
              </div>
              <button type="button" className="customization-reset-button" onClick={resetBuilder}>
                <RotateCcw size={15} aria-hidden="true" />
                Start over
              </button>
            </div>

            <section className="customization-step-panel" key={state.currentStep}>
              {state.currentStep === 1 && renderEventStep()}
              {state.currentStep === 2 && renderDetailsStep()}
              {state.currentStep === 3 && renderMenuStep()}
              {state.currentStep === 4 && renderServiceStep(
                'catering',
                'Catering service options',
                'Choose any practical service options to include in your estimate. All displayed prices are samples.',
                cateringOptions,
                state.cateringSelections,
              )}
              {state.currentStep === 5 && renderServiceStep(
                'additional',
                'Additional event options',
                'Optional finishing touches for your celebration.',
                additionalServices,
                state.additionalSelections,
              )}
              {state.currentStep === 6 && renderReviewStep()}

              {stepError && <p className="customization-step-error" role="alert">{stepError}</p>}

              {state.currentStep < 6 && (
                <div className="customization-step-actions">
                  {state.currentStep > 1 ? (
                    <button
                      type="button"
                      className="customization-back-button"
                      onClick={() => goToStep(state.currentStep - 1)}
                    >
                      <ChevronLeft size={17} aria-hidden="true" /> Back
                    </button>
                  ) : <span />}
                  {state.currentStep === 5 && (
                    <button type="button" className="customization-skip-button" onClick={() => goToStep(6)}>
                      Skip add-ons
                    </button>
                  )}
                  <button type="button" className="customization-primary-button" onClick={continueStep}>
                    {state.currentStep === 5 ? 'Review your plan' : 'Continue'}
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </div>
              )}
              {state.currentStep === 6 && (
                <div className="customization-step-actions">
                  <button
                    type="button"
                    className="customization-back-button"
                    onClick={() => goToStep(5)}
                  >
                    <ChevronLeft size={17} aria-hidden="true" /> Back to add-ons
                  </button>
                  <Link to="/book-event" className="customization-secondary-link">
                    Prefer to talk to us? <span>Contact Masha</span>
                  </Link>
                </div>
              )}
            </section>
          </div>

          <aside className="customization-price-sidebar" aria-label="Live estimate">
            <div className="customization-desktop-price-card">
              <div className="customization-price-card-heading">
                <div>
                  <span>YOUR EVENT</span>
                  <h2>Live estimate</h2>
                </div>
                <span className="customization-item-count">{totals.selectedItemCount} selected</span>
              </div>
              {selectedEvent && <p className="customization-price-event">{selectedEvent.name}</p>}
              <PriceSummary totals={totals} />
              <p className="customization-price-footnote">Your choices stay on this page until you reset or leave.</p>
            </div>
            <details className="customization-mobile-price-card">
              <summary>
                <span><strong>Live estimate</strong><small>{totals.selectedItemCount} selected items</small></span>
                <strong>{formatCurrency(totals.grandTotal)}</strong>
              </summary>
              <div className="customization-mobile-price-content">
                <PriceSummary totals={totals} />
              </div>
            </details>
          </aside>
        </div>

        <p className="customization-demo-notice">
          <strong>Preview only:</strong> this page uses local sample options and does not connect to live pricing, submit an enquiry, or contact the server.
        </p>
      </div>
    </section>
  )
}
