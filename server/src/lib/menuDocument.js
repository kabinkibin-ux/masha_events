import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parentPort, workerData } from 'node:worker_threads'
import Papa from 'papaparse'
import { XMLParser } from 'fast-xml-parser'
import yauzl from 'yauzl'
import XLSX from 'xlsx'

const require = createRequire(import.meta.url)
const textLimit = 2_000_000
const MiB = 1024 * 1024
const dishLimit = 250
const extensionOf = (name) => path.extname(name).toLowerCase()
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
const key = (value) => clean(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()
const aliases = {
  name: /^(dish(es| name)?|menu items?( name)?|items?( name)?|food( name)?|name|particulars)$/,
  category: /^(category|menu category|section|group|course|food type)$/,
  price: /^(price( inr)?|rate( inr)?|cost|amount|mrp|inr|rs)$/,
  description: /^(description|details|notes|ingredients)$/,
}
const priceText = /^(?:₹|rs\.?\s*|inr\s*)?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(?:\/-)?$/i
const bullet = /^\s*(?:[•*–—-]|\d{1,3}[.)])\s+/
const headings = /\b(?:menu|starters?|appeti[sz]ers?|main course|sides?|bread|rice|salads?|soups?|desserts?|drinks?|beverages?|snacks?|vegetarian|veg|non veg|non vegetarian|vegan|seafood|sweets?|curries|specials?)\b/i

function price(value) {
  const match = clean(value).match(priceText)
  const amount = match && Number(match[1].replaceAll(',', ''))
  return typeof amount === 'number' && Number.isFinite(amount) ? amount : null
}

function lineFields(value) {
  const raw = clean(value).replace(bullet, '')
  const match = /^(.*?)(?:\s+(?:[.·–—-]{1,}\s*)?|\s*[.·]{2,}\s*|\s*[₹])((?:₹\s*|rs\.?\s*|inr\s*)?\d[\d,]*(?:\.\d{1,2})?\s*(?:\/-)?)$/i.exec(raw)
  const hasPrice = match && /[₹]|\b(?:rs|inr)\b|\/-|[.·–—-]\s*\d/i.test(raw)
  const content = hasPrice ? match[1] : raw
  const [name, ...description] = content.split(/\s+[–—]\s+/)
  return { name: clean(name), price: hasPrice ? price(match[2]) : null, description: clean(description.join(' — ')) }
}

export function extractMenuRows(blocks, categories) {
  const dishes = []
  const categoryNames = new Map()
  for (const category of categories) {
    for (const value of [category.name, category.slug]) {
      const normalized = key(value)
      const ids = categoryNames.get(normalized) || new Set()
      ids.add(category.id)
      categoryNames.set(normalized, ids)
    }
  }
  const equivalents = new Map([['vegetarian', 'veg'], ['veg', 'vegetarian'], ['non vegetarian', 'non veg'], ['non veg', 'non vegetarian'], ['dessert', 'desserts'], ['desserts', 'dessert']])
  const findCategory = (value) => {
    const normalized = key(value)
    const ids = categoryNames.get(normalized) || categoryNames.get(equivalents.get(normalized))
    return ids?.size === 1 ? [...ids][0] : ''
  }
  let section = ''
  let columns = null
  let previous = null
  for (const block of blocks) {
    if (block.reset) {
      section = block.category || ''
      columns = null
      previous = null
    }
    for (const [index, row] of block.rows.entries()) {
      const cells = row.cells.map(clean)
      if (!cells.some(Boolean)) continue
      const header = Object.fromEntries(Object.entries(aliases).map(([field, regex]) => [field, cells.findIndex((value) => regex.test(key(value)))]))
      if (header.name >= 0 && (Object.values(header).filter((value) => value >= 0).length > 1 || cells.filter(Boolean).length === 1)) {
        columns = header
        continue
      }
      const filled = cells.filter(Boolean)
      const label = filled[0]
      const item = lineFields(label)
      const raw = row.cells[0] ?? ''
      const next = block.rows[index + 1]?.cells || []
      const headingStyle = row.heading || (/[:：]$/.test(label)) ||
        (label === label.toUpperCase() && /\p{L}/u.test(label) && label.length <= 60 && bullet.test(next[0] ?? ''))
      const sectionLabel = clean(label.replace(/[:：]$/, ''))
      if (filled.length === 1 && !bullet.test(raw) && item.price === null &&
          (findCategory(sectionLabel) || headingStyle || (headings.test(sectionLabel) && sectionLabel.split(' ').length <= 3 && !columns && (bullet.test(next[0] ?? '') || /\bmenu$/i.test(sectionLabel))))) {
        section = /^\s*(?:our\s+)?menu\s*$/i.test(sectionLabel) ? '' : sectionLabel
        previous = null
        continue
      }
      if (filled.length === 1 && !bullet.test(raw) && /^\s{2,}\(?\p{L}/u.test(raw) && previous && item.price === null) {
        previous.description = clean(`${previous.description} ${label}`).slice(0, 2000)
        continue
      }
      let fields
      if (columns && cells[columns.name]) {
        fields = {
          name: cells[columns.name],
          category: cells[columns.category] || section,
          price: price(cells[columns.price]),
          description: cells[columns.description] || '',
        }
        if (cells[columns.price] && fields.price === null) fields.uncertainPrice = true
      } else {
        const offset = filled.length > 1 && /^\d{1,3}[.)]?$/.test(label) ? 1 : 0
        fields = { ...(offset ? lineFields(filled[1]) : item), category: section }
        for (const extra of filled.slice(offset + 1)) {
          const amount = price(extra)
          if (fields.price === null && amount !== null) fields.price = amount
          else if (!fields.category && findCategory(extra)) fields.category = extra
          else fields.description = clean(`${fields.description} ${extra}`)
        }
      }
      if (!/\p{L}/u.test(fields.name) || /^(?:page\s+\d+|prices? (?:include|exclude)|all prices)\b/i.test(fields.name)) continue
      if (dishes.length >= dishLimit) throw new Error(`This document contains more than ${dishLimit} dishes. Split it into smaller imports.`)
      previous = {
        id: randomUUID(), name: fields.name.slice(0, 140), originalName: fields.name, categoryId: findCategory(fields.category),
        documentCategory: fields.category, price: fields.price === null ? '' : String(fields.price),
        description: fields.description.slice(0, 2000), source: block.source,
        review: Boolean(row.ocr || fields.uncertainPrice || fields.name.length > 140 || fields.description.length > 2000),
      }
      dishes.push(previous)
    }
  }
  return dishes
}

function readArchive(bytes, requiredEntry) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(bytes, { lazyEntries: true, validateEntrySizes: true, strictFileNames: true }, (error, zip) => {
      if (error) { reject(new Error('This document is not a valid Office archive.')); return }
      let size = 0
      let entryCount = 0
      let documentXml
      const names = new Set()
      const fail = (reason) => { zip.close(); reject(reason) }
      zip.on('error', fail)
      zip.on('end', () => requiredEntry && !documentXml ? reject(new Error('The Word document is missing its main text.')) : resolve(documentXml))
      zip.on('entry', (entry) => {
        const name = entry.fileName
        size += entry.uncompressedSize
        if (++entryCount > 1500 || size > 60 * MiB || entry.uncompressedSize > 20 * MiB ||
            names.has(name) || entry.isEncrypted() || /(?:^|\/)(?:\.\.|\.)(?:\/|$)|[:\\]|^\//.test(name) ||
            /(?:vbaProject\.bin|\/embeddings\/)/i.test(name)) {
          fail(new Error('The Office document contains unsafe, encrypted, embedded, or oversized entries.'))
          return
        }
        names.add(name)
        if (name.endsWith('/')) { zip.readEntry(); return }
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError) { fail(streamError); return }
          const chunks = []
          stream.on('data', (data) => { if (name === requiredEntry) chunks.push(data) })
          stream.on('error', fail)
          stream.on('end', () => {
            if (name === requiredEntry) documentXml = Buffer.concat(chunks).toString('utf8')
            zip.readEntry()
          })
        })
      })
      zip.readEntry()
    })
  })
}

const orderedXml = new XMLParser({ preserveOrder: true, removeNSPrefix: true, ignoreAttributes: false, parseTagValue: false, trimValues: false })
const nodeChildren = (nodes, name) => nodes.find((node) => Object.hasOwn(node, name))?.[name] || []
function wordText(nodes) {
  return nodes.map((node) => {
    if (node.t) return node.t.map((text) => text['#text'] || '').join('')
    if (node.tab || node.br) return ' '
    return Object.entries(node).filter(([name, children]) => name !== ':@' && Array.isArray(children))
      .map(([, children]) => wordText(children)).join('')
  }).join('')
}

async function wordBlocks(bytes) {
  const xml = await readArchive(bytes, 'word/document.xml')
  if (xml.length > textLimit || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('The Word document contains unsupported XML.')
  const body = nodeChildren(nodeChildren(orderedXml.parse(xml), 'document'), 'body')
  const rows = []
  for (const element of body) {
    if (element.p) {
      const properties = nodeChildren(element.p, 'pPr')
      const style = properties.find((node) => node.pStyle)?.[':@']?.['@_val'] || ''
      const prefix = properties.some((node) => node.numPr) ? '• ' : ''
      rows.push({ cells: [prefix + wordText(element.p)], heading: /heading|title/i.test(style) })
    } else if (element.tbl) {
      for (const row of element.tbl.filter((node) => node.tr)) {
        rows.push({ cells: row.tr.filter((node) => node.tc).map((node) => node.tc.filter((part) => part.p).map((part) => wordText(part.p)).join(' ')) })
      }
    }
  }
  return [{ source: 'Word document', rows }]
}

function pdfLines(items) {
  const groups = []
  for (const item of items) {
    if (!item.str?.trim()) continue
    const x = item.transform[4]
    const y = item.transform[5]
    let line = groups.find((row) => Math.abs(row.y - y) <= 2)
    if (!line) { line = { y, entries: [] }; groups.push(line) }
    line.entries.push({ x, width: item.width, value: item.str })
  }
  return groups.sort((a, b) => b.y - a.y).map(({ entries }) => {
    const cells = []
    let edge = -Infinity
    for (const entry of entries.sort((a, b) => a.x - b.x)) {
      if (entry.x - edge > 20) cells.push(entry.value)
      else cells[cells.length - 1] += (entry.x - edge > 1 ? ' ' : '') + entry.value
      edge = entry.x + entry.width
    }
    return { cells }
  })
}

async function pdfBlocks(bytes, warnings) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({ data: Uint8Array.from(bytes), isEvalSupported: false, useSystemFonts: true, maxImageSize: 12_000_000,
    standardFontDataUrl: pathToFileURL(path.join(path.dirname(require.resolve('pdfjs-dist/package.json')), 'standard_fonts') + path.sep).href })
  let ocr
  let scannedPages = 0
  try {
    const pdf = await task.promise
    if (pdf.numPages > 40) throw new Error('PDF menus must have 40 pages or fewer.')
    const blocks = []
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const { items } = await page.getTextContent()
      let rows = pdfLines(items)
      if (rows.flatMap((row) => row.cells).join('').replace(/[^\p{L}]/gu, '').length < 20) {
        if (++scannedPages > 12) throw new Error('Split scanned PDFs into imports of 12 scanned pages or fewer.')
        const { createCanvas } = await import('@napi-rs/canvas')
        if (!ocr) {
          const { createWorker } = await import('tesseract.js')
          const language = require('@tesseract.js-data/eng')
          ocr = await createWorker('eng', 1, { langPath: language.langPath, gzip: language.gzip, cacheMethod: 'none' })
        }
        const base = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(3, 2200 / Math.max(base.width, base.height)) })
        const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
        const result = await ocr.recognize(canvas.toBuffer('image/png'))
        rows = result.data.text.split(/\r?\n/).map((line) => ({ cells: [line], ocr: true }))
        warnings.push(`Page ${number}: ${result.data.text.trim() ? 'OCR text requires verification.' : 'OCR found no readable text.'}`)
      }
      blocks.push({ source: `PDF page ${number}`, rows })
      page.cleanup()
    }
    return blocks
  } finally {
    await ocr?.terminate()
    await task.destroy()
  }
}

export async function parseDocument(filename, buffer, categories) {
  const bytes = Buffer.from(buffer)
  const ext = extensionOf(filename)
  const warnings = []
  let blocks
  if (ext === '.xlsx' || ext === '.xls') {
    if (ext === '.xlsx') await readArchive(bytes)
    else if (bytes.subarray(0, 8).toString('hex') !== 'd0cf11e0a1b11ae1') throw new Error('This is not a supported binary Excel workbook.')
    const workbook = XLSX.read(bytes, { type: 'buffer', sheetRows: 2000, dense: true, cellHTML: false, cellFormula: false, cellStyles: false })
    if (workbook.SheetNames.length > 40) throw new Error('Excel menus must have 40 sheets or fewer.')
    blocks = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name]
      const range = sheet['!fullref'] || sheet['!ref'] || 'A1'
      const bounds = XLSX.utils.decode_range(range).e
      if (bounds.r >= 2000 || bounds.c >= 64) throw new Error(`Sheet “${name}” exceeds 2,000 rows or 64 columns.`)
      return { source: name, reset: true, category: /^(sheet\s*\d+|menu)$/i.test(name) ? '' : name,
        rows: XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', blankrows: false }).map((cells) => ({ cells })) }
    })
  } else if (ext === '.docx') {
    blocks = await wordBlocks(bytes)
  } else if (ext === '.pdf' && bytes.subarray(0, 5).toString() === '%PDF-') {
    blocks = await pdfBlocks(bytes, warnings)
  } else if (ext === '.csv' || ext === '.txt') {
    const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8'
    const text = new TextDecoder(encoding, { fatal: true }).decode(bytes)
    if (text.length > textLimit || /[\0-\x08\x0b\x0c\x0e-\x1f]/.test(text)) throw new Error('Use a valid UTF-8 or UTF-16 plain-text menu.')
    if (ext === '.csv') {
      const result = Papa.parse(text, { skipEmptyLines: 'greedy' })
      if (result.errors.some((error) => error.type === 'Quotes')) throw new Error('The CSV contains an invalid quoted field.')
      blocks = [{ source: 'CSV', rows: result.data.map((cells) => ({ cells })) }]
    } else {
      blocks = [{ source: 'Text document', rows: text.split(/\r?\n/).map((line) => {
        if (/^\s*#{1,6}\s+/.test(line)) return { cells: [line.replace(/^\s*#{1,6}\s+/, '')], heading: true }
        return { cells: line.includes('|') ? line.trim().replace(/^\||\|$/g, '').split('|') : line.split(/\t+|\s{3,}(?=\S)/) }
      }) }]
    }
  } else {
    throw new Error('Choose a valid XLSX, XLS, CSV, PDF, DOCX, or TXT document.')
  }
  const dishes = extractMenuRows(blocks, categories)
  if (!dishes.length) throw new Error('No dishes could be extracted. Check that the document contains readable menu text.')
  return { dishes, warnings }
}

if (parentPort && workerData) {
  try {
    parentPort.postMessage({ data: await parseDocument(workerData.filename, workerData.bytes, workerData.categories) })
  } catch (error) {
    parentPort.postMessage({ error: error.message || 'The menu document could not be read.' })
  }
}
