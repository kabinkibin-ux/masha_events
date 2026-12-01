const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN_X = 48
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2
const BOTTOM_MARGIN = 56

function sanitizePdfText(value) {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapePdfString(text) {
  return sanitizePdfText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text, maxChars) {
  const clean = sanitizePdfText(text)
  if (!clean) return []
  const words = clean.split(' ')
  const lines = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word.length > maxChars ? word.slice(0, maxChars) : word
    }
  }
  if (current) lines.push(current)
  return lines
}

function groupMenuItems(categories, items) {
  const grouped = []
  const assignedIds = new Set()

  for (const category of categories) {
    const catId = String(category._id || category.id || '')
    const catSlug = String(category.slug || '')
    const catName = category.name || ''

    const matching = items.filter((item) => {
      const itemId = String(item._id || item.id || item.slug || item.name)
      const itemCatId = String(item.categoryId?._id || item.categoryId || '')
      const matches = (
        (catId && itemCatId === catId)
        || (catSlug && itemCatId === catSlug)
        || (catName && (item.category === catName || item.categoryName === catName))
      )
      if (matches) assignedIds.add(itemId)
      return matches
    })

    if (matching.length > 0) {
      grouped.push({ name: catName || 'Menu Selection', items: matching })
    }
  }

  const remaining = items.filter((item) => {
    const itemId = String(item._id || item.id || item.slug || item.name)
    return !assignedIds.has(itemId)
  })

  if (remaining.length > 0) {
    grouped.push({
      name: grouped.length > 0 ? 'More Dishes' : 'All Menu Options',
      items: remaining,
    })
  }

  return grouped
}

function drawText(commands, { font, size, x, y, color, text }) {
  const [r, g, b] = color
  commands.push(
    `BT /${font} ${size} Tf ${r} ${g} ${b} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfString(text)}) Tj ET`,
  )
}

function drawRect(commands, { x, y, width, height, fill }) {
  const [r, g, b] = fill
  commands.push(
    `q ${r} ${g} ${b} rg ${x.toFixed(2)} ${y.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f Q`,
  )
}

function drawLine(commands, { x1, y1, x2, y2, color, width = 1 }) {
  const [r, g, b] = color
  commands.push(
    `q ${r} ${g} ${b} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`,
  )
}

const TEAL = [0.024, 0.239, 0.196]
const GOLD = [0.725, 0.522, 0.141]
const BODY = [0.239, 0.165, 0.086]
const MUTED = [0.38, 0.35, 0.31]
const CREAM = [0.973, 0.957, 0.914]
const BORDER = [0.88, 0.84, 0.76]

const DEFAULT_DISH_PRICES = {
  'paneer-tikka': { price: 220, unit: 'plate' },
  'vegetable-biryani': { price: 220, unit: 'plate' },
  'garden-fresh-salad': { price: 110, unit: 'plate' },
  'chicken-biryani': { price: 320, unit: 'plate' },
  'pepper-chicken-curry': { price: 280, unit: 'plate' },
  'grilled-chicken-platter': { price: 340, unit: 'plate' },
  'welcome-canapes': { price: 160, unit: 'guest' },
  'celebration-buffet': { price: 650, unit: 'guest' },
  'chocolate-celebration-cake': { price: 1200, unit: 'kg' },
  'fresh-fruit-pastry-selection': { price: 180, unit: 'plate' },
}

function formatPdfPrice(item) {
  if (item?.priceLabel && String(item.priceLabel).trim()) {
    return sanitizePdfText(item.priceLabel)
  }
  const fallback = DEFAULT_DISH_PRICES[item?.slug]
  const rawPrice = item?.price !== null && item?.price !== undefined && item?.price !== ''
    ? item.price
    : fallback?.price
  const numericPrice = rawPrice !== null && rawPrice !== undefined && rawPrice !== ''
    ? Number(rawPrice)
    : NaN
  if (Number.isFinite(numericPrice) && numericPrice >= 0) {
    const formatted = `Rs. ${numericPrice.toLocaleString('en-IN')}`
    const unit = (item?.unit ? sanitizePdfText(item.unit) : '') || fallback?.unit || ''
    return unit ? `${formatted} / ${unit}` : formatted
  }
  return ''
}

export function buildMenuPdfBytes({ categories = [], items = [] }) {
  const groups = groupMenuItems(categories, items)
  const pages = []
  let commands = []
  let y = PAGE_HEIGHT

  const startPage = (isFirst) => {
    commands = []
    if (isFirst) {
      drawRect(commands, { x: 0, y: PAGE_HEIGHT - 122, width: PAGE_WIDTH, height: 122, fill: CREAM })
      drawText(commands, {
        font: 'F2',
        size: 10,
        x: MARGIN_X,
        y: PAGE_HEIGHT - 44,
        color: GOLD,
        text: 'MASHA CATERING & EVENTS',
      })
      drawText(commands, {
        font: 'F3',
        size: 28,
        x: MARGIN_X,
        y: PAGE_HEIGHT - 74,
        color: TEAL,
        text: 'Complete Catering Menu',
      })
      drawText(commands, {
        font: 'F1',
        size: 10,
        x: MARGIN_X,
        y: PAGE_HEIGHT - 96,
        color: MUTED,
        text: `${items.length} curated dishes across ${groups.length} ${groups.length === 1 ? 'category' : 'categories'}`,
      })
      drawLine(commands, {
        x1: MARGIN_X,
        y1: PAGE_HEIGHT - 122,
        x2: PAGE_WIDTH - MARGIN_X,
        y2: PAGE_HEIGHT - 122,
        color: GOLD,
        width: 1.2,
      })
      y = PAGE_HEIGHT - 152
    } else {
      drawText(commands, {
        font: 'F2',
        size: 9,
        x: MARGIN_X,
        y: PAGE_HEIGHT - 36,
        color: GOLD,
        text: 'MASHA CATERING & EVENTS  -  MENU',
      })
      drawLine(commands, {
        x1: MARGIN_X,
        y1: PAGE_HEIGHT - 46,
        x2: PAGE_WIDTH - MARGIN_X,
        y2: PAGE_HEIGHT - 46,
        color: BORDER,
        width: 0.75,
      })
      y = PAGE_HEIGHT - 72
    }
  }

  const finishPage = () => {
    pages.push(commands)
  }

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < BOTTOM_MARGIN) {
      finishPage()
      startPage(false)
    }
  }

  startPage(true)

  for (const group of groups) {
    ensureSpace(58)
    drawText(commands, {
      font: 'F3',
      size: 16,
      x: MARGIN_X,
      y,
      color: TEAL,
      text: group.name,
    })
    y -= 8
    drawLine(commands, {
      x1: MARGIN_X,
      y1: y,
      x2: MARGIN_X + 64,
      y2: y,
      color: GOLD,
      width: 1.4,
    })
    y -= 18

    for (const item of group.items) {
      const priceText = formatPdfPrice(item)
      const itemHeight = 20
      ensureSpace(itemHeight)

      drawRect(commands, { x: MARGIN_X + 2, y: y + 2, width: 4, height: 4, fill: GOLD })
      drawText(commands, {
        font: 'F2',
        size: 11,
        x: MARGIN_X + 14,
        y,
        color: BODY,
        text: item.name || 'Menu Dish',
      })
      if (priceText) {
        drawText(commands, {
          font: 'F2',
          size: 10,
          x: PAGE_WIDTH - MARGIN_X - Math.min(180, priceText.length * 5.8),
          y,
          color: GOLD,
          text: priceText,
        })
      }
      y -= 20
    }

    y -= 10
  }

  finishPage()

  const totalPages = pages.length
  pages.forEach((pageCommands, index) => {
    drawLine(pageCommands, {
      x1: MARGIN_X,
      y1: 38,
      x2: PAGE_WIDTH - MARGIN_X,
      y2: 38,
      color: BORDER,
      width: 0.6,
    })
    drawText(pageCommands, {
      font: 'F1',
      size: 8.5,
      x: MARGIN_X,
      y: 24,
      color: MUTED,
      text: 'Masha Catering & Events  |  www.mashacatering.com',
    })
    drawText(pageCommands, {
      font: 'F1',
      size: 8.5,
      x: PAGE_WIDTH - MARGIN_X - 52,
      y: 24,
      color: MUTED,
      text: `Page ${index + 1} of ${totalPages}`,
    })
  })

  // Assemble PDF objects
  const objects = []
  const addObject = (body) => {
    objects.push(body)
    return objects.length
  }

  const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
  const fontSerifBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>')

  const pagesPlaceholderId = addObject('')
  const pageIds = []

  for (const pageCommands of pages) {
    const stream = pageCommands.join('\n')
    const contentId = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R /F3 ${fontSerifBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    )
    pageIds.push(pageId)
  }

  objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`)

  let pdf = '%PDF-1.4\n'
  const offsets = [0]

  objects.forEach((body, idx) => {
    offsets.push(pdf.length)
    pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`
  })

  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`

  return new TextEncoder().encode(pdf)
}

export function downloadMenuPdf({ categories, items, filename = 'Masha-Catering-Menu.pdf' }) {
  const bytes = buildMenuPdfBytes({ categories, items })
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
