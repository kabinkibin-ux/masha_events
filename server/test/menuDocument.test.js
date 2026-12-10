import test from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '@napi-rs/canvas'
import XLSX from 'xlsx'
import { TextReader, Uint8ArrayWriter, ZipWriter } from '@zip.js/zip.js'
import { parseDocument } from '../src/lib/menuDocument.js'
import { findMatches } from '../../src/admin/bulkMenuMatching.js'

const categories = [{ id: 'veg', name: 'Veg', slug: 'veg' }, { id: 'desserts', name: 'Desserts', slug: 'desserts' }]

function pdf(pages, image) {
  const objects = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  if (image) objects.push(Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`),
    image.bytes, Buffer.from('\nendstream'),
  ]))
  const references = []
  for (const source of pages) {
    const content = image ? 'q 500 0 0 220 40 400 cm /Scan Do Q' : source.map((line, index) =>
      `BT /F1 18 Tf 50 ${750 - index * 32} Td (${line}) Tj ET`).join('\n')
    const contentId = objects.push(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`)
    references.push(objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> ${image ? '/XObject << /Scan 4 0 R >>' : ''} >> /Contents ${contentId} 0 R >>`))
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${references.map((number) => `${number} 0 R`).join(' ')}] >>`
  const output = [Buffer.from('%PDF-1.4\n')]
  const offsets = [0]
  for (const [index, object] of objects.entries()) {
    offsets.push(output.reduce((sum, chunk) => sum + chunk.length, 0))
    output.push(Buffer.from(`${index + 1} 0 obj\n`), Buffer.from(object), Buffer.from('\nendobj\n'))
  }
  const end = output.reduce((sum, chunk) => sum + chunk.length, 0)
  output.push(Buffer.from(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((offset) =>
    String(offset).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Root 1 0 R /Size ${offsets.length} >>\nstartxref\n${end}\n%%EOF\n`))
  return Buffer.concat(output)
}

test('extracts 100 dishes across Excel sheets and supports legacy XLS', async () => {
  const workbook = XLSX.utils.book_new()
  for (const [index, name] of ['Veg', 'Desserts'].entries()) {
    const rows = [['Item name', 'Price', 'Description'], ...Array.from({ length: 50 }, (_, row) => [
      `Dish ${index * 50 + row + 1}`, row + 100, 'Menu description',
    ])]
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name)
  }
  for (const bookType of ['xlsx', 'xls']) {
    const { dishes } = await parseDocument(`menu.${bookType}`, XLSX.write(workbook, { type: 'buffer', bookType }), categories)
    assert.equal(dishes.length, 100)
    assert.equal(new Set(dishes.map((dish) => dish.id)).size, 100)
    assert.deepEqual([dishes[0].name, dishes[0].categoryId, dishes[0].price, dishes[0].description], ['Dish 1', 'veg', '100', 'Menu description'])
    assert.equal(dishes[99].categoryId, 'desserts')
  }
})

test('extracts multipage PDF menus and maps headings without changing dish names', async () => {
  const result = await parseDocument('menu.pdf', pdf([
    ['Veg:', '1. Paneer Tikka ... 180', '2. Jeera Rice ... 110'],
    ['Desserts:', '1. Gulab Jamun ... 90'],
  ]), categories)
  assert.deepEqual(result.dishes.map(({ name, price, categoryId, source }) => [name, price, categoryId, source]), [
    ['Paneer Tikka', '180', 'veg', 'PDF page 1'], ['Jeera Rice', '110', 'veg', 'PDF page 1'],
    ['Gulab Jamun', '90', 'desserts', 'PDF page 2'],
  ])
})

test('runs OCR on a scanned PDF and marks the extracted dishes for review', { timeout: 30000 }, async () => {
  const canvas = createCanvas(1000, 440)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, 1000, 440)
  context.fillStyle = '#000'
  context.font = '54px sans-serif'
  context.fillText('Desserts:', 45, 100)
  context.fillText('1. Gulab Jamun   ...   90', 45, 215)
  context.fillText('2. Vanilla Ice Cream   ...   120', 45, 330)
  const result = await parseDocument('scan.pdf', pdf([[]], { width: 1000, height: 440, bytes: canvas.toBuffer('image/jpeg') }), categories)
  assert.ok(result.dishes.some((dish) => /Gulab Jamun/i.test(dish.name) && dish.review))
  assert.ok(result.warnings.some((warning) => warning.includes('OCR')))
})

test('extracts ordinary text lists and CSV without requiring an image filename column', async () => {
  const text = await parseDocument('menu.txt', Buffer.from('Veg:\n• Paneer Tikka — smoky starter\n• Jeera Rice  ₹110\nDesserts:\n• Gulab Jamun'), categories)
  assert.deepEqual(text.dishes.map(({ name, categoryId, description }) => [name, categoryId, description]), [
    ['Paneer Tikka', 'veg', 'smoky starter'], ['Jeera Rice', 'veg', ''], ['Gulab Jamun', 'desserts', ''],
  ])
  const csv = await parseDocument('menu.csv', Buffer.from('Dish,Category,Price,Description\n"Rice, Jeera",Veg,110,"Rice, cumin"'), categories)
  assert.equal(csv.dishes[0].name, 'Rice, Jeera')
  assert.equal(csv.dishes[0].description, 'Rice, cumin')
  const numberedName = await parseDocument('numbered.txt', Buffer.from('Starters:\n1. Chicken 65'), categories)
  assert.equal(numberedName.dishes[0].name, 'Chicken 65')
  await assert.rejects(parseDocument('invalid.docx', Buffer.from('not an archive'), categories), /Office archive/)
})

test('extracts Word category headings and dish table rows', async () => {
  const zip = new ZipWriter(new Uint8ArrayWriter())
  await zip.add('word/document.xml', new TextReader(`<?xml version="1.0"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Veg</w:t></w:r></w:p>
      <w:tbl><w:tr>
        <w:tc><w:p><w:r><w:t>Dish Name</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Price</w:t></w:r></w:p></w:tc>
      </w:tr><w:tr>
        <w:tc><w:p><w:r><w:t>Spinach </w:t></w:r><w:r><w:t>Paneer</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>165</w:t></w:r></w:p></w:tc>
      </w:tr></w:tbl>
      <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Desserts</w:t></w:r></w:p>
      <w:p><w:r><w:t>Badam Halwa</w:t></w:r></w:p>
    </w:body></w:document>`))
  const result = await parseDocument('menu.docx', await zip.close(), categories)
  assert.deepEqual(result.dishes.map(({ name, categoryId, price }) => [name, categoryId, price]), [
    ['Spinach Paneer', 'veg', '165'], ['Badam Halwa', 'desserts', ''],
  ])
})

test('matches independent image IDs, detects ambiguity, and guards dietary conflicts', () => {
  const dishes = [
    { id: 'paneer', name: 'Paneer Tikka', categoryId: 'veg' },
    { id: 'rice', name: 'Jeera Rice', categoryId: 'veg' },
    { id: 'dessert', name: 'Gulab Jamun', categoryId: 'desserts' },
    { id: 'missing', name: 'Vanilla Ice Cream', categoryId: 'desserts' },
  ]
  const fixture = (id, filename, visualName, path = filename) => ({ id, file: { name: filename }, visualName, path, token: id })
  const images = [
    fixture('jamun-a', 'gulab_jamun.png', 'Gulab Jamun'),
    fixture('actual-rice', 'IMG_6552.png', 'Jeera Rice', 'Veg/Rice/IMG_6552.png'),
    fixture('chicken', 'Paneer Tikka.png', 'Chicken Tikka'),
    fixture('jamun-b', 'Gulab Jamun.jpg', 'Gulab Jamun'),
    fixture('paneer-file', 'panner-tika_01.png', 'Paneer Tikka'),
  ]
  const result = findMatches(dishes, images, categories)
  assert.equal(result.get('rice').imageId, 'actual-rice')
  assert.equal(result.get('paneer').imageId, 'paneer-file')
  assert.ok(!result.get('paneer').candidates.some(({ id }) => id === 'chicken'))
  assert.equal(result.get('dessert').proposal, 'Multiple Possible Matches')
  assert.equal(result.get('dessert').imageId, '')
  assert.equal(result.get('missing').proposal, 'Image Not Found')
  assert.deepEqual(findMatches(dishes, [...images].reverse(), categories), result)
  const numbered = findMatches([{ id: '65', name: 'Chicken 65' }], [fixture('555', 'Chicken_555.png', 'Chicken 555')], categories)
  assert.equal(numbered.get('65').imageId, '')
})
