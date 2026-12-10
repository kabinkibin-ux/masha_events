import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { getConfig } from '../src/config/env.js'
import { Admin, Category, Media, MenuItem } from '../src/models/index.js'
import { filenameSuggestion, normalizeDishName } from '../src/routes/menuBulk.js'

test('normalizes category duplicate keys and rejects camera filenames as dish suggestions', () => {
  assert.equal(normalizeDishName('  Paneer—TIKKA  '), 'paneer tikka')
  assert.equal(filenameSuggestion('PaneerTikka_02.webp'), 'Paneer Tikka')
  assert.equal(filenameSuggestion('Chicken_briyani.jpg'), 'Chicken Biryani')
  assert.equal(filenameSuggestion('IMG_20261101_2324.png'), '')
})

test('bulk menu uploads preserve image identity and publish verified rows', {
  skip: !process.env.MONGOD_TEST_BINARY,
  timeout: 60000,
}, async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-menu-bulk-'))
  const portProbe = net.createServer().listen(0, '127.0.0.1')
  await once(portProbe, 'listening')
  const port = portProbe.address().port
  await new Promise((resolve) => portProbe.close(resolve))
  const mongod = spawn(process.env.MONGOD_TEST_BINARY, ['--bind_ip', '127.0.0.1', '--port', String(port),
    '--dbpath', directory, '--logpath', path.join(directory, 'mongo.log')], { windowsHide: true, stdio: 'ignore' })
  const exited = once(mongod, 'exit')
  t.after(async () => {
    await mongoose.disconnect()
    mongod.kill()
    await exited
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })
  const uri = `mongodb://127.0.0.1:${port}/masha_bulk_test`
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 })
  await Promise.all([Admin.init(), Category.init(), Media.init(), MenuItem.init()])
  const app = createApp(getConfig({
    NODE_ENV: 'test', SESSION_SECRET: 'bulk-test-session-secret-with-enough-length',
    MONGODB_URI: uri, UPLOAD_DIR: path.join(directory, 'uploads'), OPENAI_API_KEY: 'test-key',
  }))
  const category = await Category.create({ name: 'Veg', slug: 'veg', isPublished: true })
  const categoryId = String(category._id)
  await Admin.create({ email: 'bulk-test@example.test', passwordHash: await bcrypt.hash('bulk-test-password', 4) })
  const client = request.agent(app)
  await request(app).get('/api/admin/menu-bulk').expect(401)
  const initial = await client.get('/api/auth/csrf').expect(200)
  const login = await client.post('/api/auth/login').set('x-csrf-token', initial.body.data.token)
    .send({ email: 'bulk-test@example.test', password: 'bulk-test-password' }).expect(200)
  const csrf = login.body.data.token
  await client.get('/api/admin/menu-bulk').expect(200)
  const extracted = await client.post('/api/admin/menu-bulk/document').set('x-csrf-token', csrf)
    .attach('document', Buffer.from('Veg:\n1. Jeera Rice\n2. Paneer Tikka'), 'menu.txt').expect(200)
  assert.deepEqual(extracted.body.data.dishes.map((dish) => dish.name), ['Jeera Rice', 'Paneer Tikka'])
  const photo = (asset) => fs.readFile(new URL(`../../src/assets/${asset}`, import.meta.url))
  const [paneer, rice, buffet, other] = await Promise.all([
    photo('menu-paneer-tikka.png'), photo('gallery/rice.jpg'), photo('gallery/buffet.jpg'), photo('menu-hero-food.webp'),
  ])
  const paneerId = randomUUID()
  const riceId = randomUUID()
  const badId = randomUUID()
  const matchImage = (route, bytes, filename, type) =>
    client.post(route).set('x-csrf-token', csrf).attach('image', bytes, { filename, contentType: type })
  const analyse = (id, bytes, filename, type) => matchImage(`/api/admin/menu-bulk/${id}/analyse`, bytes, filename, type)
  const save = (id, bytes, filename, type, token, name, verified = 'true') =>
    matchImage(`/api/admin/menu-bulk/${id}/save`, bytes, filename, type)
      .field('token', token).field('verified', verified).field('name', name).field('categoryId', categoryId)

  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    const body = JSON.parse(options.body)
    assert.equal(body.store, false)
    const bytes = Buffer.from(body.input[0].content[1].image_url.split(',')[1], 'base64')
    const isPaneer = bytes.equals(paneer)
    calls.push(isPaneer ? 'paneer' : 'rice')
    if (isPaneer) await delay(200)
    return Response.json({ output: [{ content: [{ type: 'output_text', text: JSON.stringify({
      name: isPaneer ? 'Paneer Tikka' : 'Jeera Rice', categoryId, confident: true,
    }) }] }] })
  })
  const order = []
  const [p, r] = await Promise.all([
    analyse(paneerId, paneer, 'Paneer Tikka.png', 'image/png').expect(200).then((response) => { order.push(response.body.data.id); return response.body.data }),
    analyse(riceId, rice, 'IMG_1234.jpg', 'image/jpeg').expect(200).then((response) => { order.push(response.body.data.id); return response.body.data }),
  ])
  assert.deepEqual(order, [riceId, paneerId])
  assert.equal(calls.length, 2)
  assert.equal(p.status, 'Matched')
  assert.equal(r.status, 'Review Required')
  assert.equal(r.name, 'Jeera Rice')
  assert.equal(r.filenameName, '')
  assert.equal(await MenuItem.countDocuments(), 0)

  await analyse(badId, Buffer.from('invalid'), 'invalid.png', 'image/png').expect(415)
  await client.post(`/api/admin/menu-bulk/${badId}/analyse`).expect(403)
  await save(paneerId, paneer, 'Paneer Tikka.png', 'image/png', p.token, 'Paneer Tikka', 'false').expect(422)
  await save(paneerId, rice, 'Jeera Rice.jpg', 'image/jpeg', p.token, 'Paneer Tikka').expect(422)
  await save(riceId, rice, 'IMG_1234.jpg', 'image/jpeg', p.token, 'Jeera Rice').expect(422)
  const [savedPaneer, savedRice] = await Promise.all([
    save(paneerId, paneer, 'Paneer Tikka.png', 'image/png', p.token, 'Grilled Paneer Tikka').expect(200),
    save(riceId, rice, 'IMG_1234.jpg', 'image/jpeg', r.token, 'Jeera Rice').expect(200),
  ])
  assert.notEqual(savedPaneer.body.data.menuItemId, savedRice.body.data.menuItemId)
  const menu = (await client.get('/api/public/menu').expect(200)).body.data
  for (const [name, bytes] of [['Grilled Paneer Tikka', paneer], ['Jeera Rice', rice]]) {
    const item = menu.items.find((record) => record.name === name)
    assert.equal(item.categoryId, categoryId)
    assert.deepEqual(await fs.readFile(path.join(app.locals.uploadDir, path.basename(item.image))), bytes)
  }
  await save(paneerId, paneer, 'Paneer Tikka.png', 'image/png', p.token, 'Grilled Paneer Tikka').expect(200)
  assert.equal(await MenuItem.countDocuments(), 2)

  globalThis.fetch = async () => new Response('', { status: 503 })
  const failedVision = (await analyse(badId, buffet, 'Vegetable Buffet.jpg', 'image/jpeg').expect(200)).body.data
  assert.equal(failedVision.status, 'Review Required')
  assert.equal(failedVision.name, 'Vegetable Buffet')
  assert.match(failedVision.note, /Vision could not analyse/)
  await save(badId, buffet, 'Vegetable Buffet.jpg', 'image/jpeg', failedVision.token, '  GRILLED--PANEER TIKKA ').expect(409)
  await save(badId, buffet, 'Vegetable Buffet.jpg', 'image/jpeg', failedVision.token, 'Vegetable Buffet').expect(200)

  const legacyUpload = await matchImage('/api/admin/media/upload', other, 'legacy.webp', 'image/webp').expect(201)
  const legacy = await client.post('/api/admin/menu').set('x-csrf-token', csrf).send({
    name: 'Legacy Dish', slug: 'legacy-dish', categoryId, image: legacyUpload.body.data.url,
  }).expect(201)
  const duplicateImage = (await analyse(randomUUID(), other, 'Another Dish.webp', 'image/webp').expect(200)).body.data
  assert.equal(duplicateImage.status, 'Duplicate Detected')
  assert.equal(duplicateImage.imageDuplicate, true)
  const legacyId = legacy.body.data.id
  await client.patch(`/api/admin/menu/${legacyId}`).set('x-csrf-token', csrf).send({ name: 'Updated Legacy Dish' }).expect(200)
  await client.delete(`/api/admin/menu/${legacyId}`).set('x-csrf-token', csrf).expect(200)

  const dishId = extracted.body.data.dishes[0].id
  const selectedImage = (reuse) => matchImage(`/api/admin/menu-bulk/${dishId}/save`, paneer, 'Paneer Tikka.png', 'image/png')
    .field('imageId', paneerId).field('token', p.token).field('verified', 'true')
    .field('name', 'Shared Photo Dish').field('categoryId', categoryId).field('reuseImage', String(reuse))
    .field('description', 'Verified menu description')
  await selectedImage(false).expect(409)
  const shared = await selectedImage(true).expect(200)
  assert.equal(shared.body.data.id, dishId)
  assert.equal(shared.body.data.imageId, paneerId)
  assert.equal((await MenuItem.findById(shared.body.data.menuItemId)).description, 'Verified menu description')
  assert.equal((await selectedImage(true).expect(200)).body.data.menuItemId, shared.body.data.menuItemId)
  const duplicates = await client.post('/api/admin/menu-bulk/duplicates').set('x-csrf-token', csrf)
    .send({ rows: [{ id: dishId, name: 'shared-photo dish', categoryId }] }).expect(200)
  assert.deepEqual(duplicates.body.data.duplicates, [dishId])

  const documentDish = extracted.body.data.dishes[1]
  const documentPayload = {
    name: 'Document Dish Without Photo', categoryId, price: '120',
    documentToken: documentDish.documentToken, verified: 'true',
  }
  const saveDocument = (id, payload) => client.post(`/api/admin/menu-bulk/${id}/save`).set('x-csrf-token', csrf).send(payload)
  await saveDocument(randomUUID(), documentPayload).expect(422)
  await saveDocument(documentDish.id, { ...documentPayload, verified: 'false' }).expect(422)
  const savedDocument = (await saveDocument(documentDish.id, documentPayload).expect(200)).body.data
  assert.equal(savedDocument.imageId, '')
  assert.equal((await saveDocument(documentDish.id, documentPayload).expect(200)).body.data.menuItemId, savedDocument.menuItemId)
  const documentRecord = await MenuItem.findById(savedDocument.menuItemId)
  assert.equal(documentRecord.image, undefined)
  assert.equal(documentRecord.price, 120)

  const nonVeg = await Category.create({ name: 'Non-Veg', slug: 'non-veg', isPublished: true })
  const fallback = (await analyse(randomUUID(), other, 'Chicken_briyani.webp', 'image/webp').expect(200)).body.data
  assert.equal(fallback.name, 'Chicken Biryani')
  assert.equal(fallback.categoryId, String(nonVeg._id))
  assert.equal(fallback.visualName, '')
  assert.equal(fallback.status, 'Review Required')
})
