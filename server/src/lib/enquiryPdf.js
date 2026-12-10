import PDFDocument from 'pdfkit'
import { formatPaise } from './eventPricing.js'

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function describeService({ name, level, items = [] }) {
  return [name, level, items.map((item) => item.name).join(', ')].filter(Boolean).join(' · ')
}

const money = (paise) => formatPaise(paise).replace('₹', 'INR ')

export function createEnquiryPdf(enquiry) {
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: 'Masha Event Enquiry' } })
  const buffers = []
  const result = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => buffers.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(buffers)))
    doc.on('error', reject)
  })
  const section = (heading, entries) => {
    const lines = entries.filter(Boolean)
    if (!lines.length) return
    if (doc.y > doc.page.height - doc.page.margins.bottom - 45) doc.addPage()
    doc.moveDown(0.7).font('Helvetica-Bold').fontSize(13).fillColor('#073D32').text(heading)
    doc.moveDown(0.25).font('Helvetica').fontSize(10).fillColor('#212722')
    for (const line of lines) doc.text(line, { paragraphGap: 3 })
  }

  doc.font('Helvetica').fontSize(11).fillColor('#073D32').text('Masha Catering & Events')
  doc.moveDown(0.4).font('Helvetica-Bold').fontSize(25).text('Event Enquiry')
  doc.moveDown(0.3).font('Helvetica').fontSize(10).fillColor('#212722').text(`Reference ${enquiry._id}`)

  const plan = enquiry.customization
  section('Contact details', [enquiry.name || enquiry.customerName, enquiry.phone, enquiry.email,
    plan?.contactMethod && `Preferred contact method: ${plan.contactMethod}`])
  section('Event details', [enquiry.eventType, formatDate(enquiry.eventDate),
    enquiry.guestCount && `Guests: ${enquiry.guestCount}`, plan?.location,
    plan?.servingTime && `Serving time: ${plan.servingTime}`,
    enquiry.createdAt && `Submitted: ${formatDate(enquiry.createdAt)}`, enquiry.status && `Status: ${enquiry.status}`])

  if (plan) {
    const meals = plan.meals || (plan.meal ? [plan.meal] : [])
    const includedDishIds = new Set(meals.flatMap(({ dishes = [] }) => dishes.map(({ id }) => id)))
    section('Selected package', [plan.packageName])
    section('Food menu', [...meals.flatMap(({ name, dishes = [] }) => [name, ...dishes.map((dish) => `• ${dish.name}`)]),
      ...(plan.dishes || []).filter(({ id }) => !includedDishIds.has(id)).map(({ name }) => name), plan.foodNotes])
    section('Included services', (plan.included || []).map(describeService))
    section('Add-ons and upgrades', [...(plan.addOns || []), ...(plan.upgrades || [])].map(describeService))
    section('Counters', (plan.counters || []).map(describeService))
  }

  section('Customer requirements', [...new Set([enquiry.requirements, plan?.eventNotes,
    plan?.staffNotes, plan?.serviceNotes, plan?.counterNotes, plan?.instructions])])

  const quote = plan?.quotation
  if (quote && !quote.overflow) {
    const lines = quote.lines || []
    const pending = quote.pending || []
    section('Estimated quotation', [
      ...lines.map(({ name, totalPaise }) => `${name}: ${money(totalPaise)}`),
      ...pending.map(({ name }) => `${name}: On request`),
      lines.length ? `${pending.length ? 'Estimated total of priced items' : 'Estimated event total'}: ${money(quote.totalPaise)}` : 'Estimate on request',
      'Final pricing is subject to confirmation by the catering team.',
    ])
  }

  doc.end()
  return result
}
