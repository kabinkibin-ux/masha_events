import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import request from 'supertest'
import { createPortfolioFixture, email, password } from '../support/portfolioFixture.js'
import { EventItem } from '../src/models/index.js'

const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+y0ioAAAAASUVORK5CYII=', 'base64')
const video = Buffer.from('000000186674797069736f6d0000020069736f6d69736f32', 'hex')

test('Our Works lifecycle uses existing models, ordered media, scoped slugs and authenticated uploads', async (t) => {
  const fixture = await createPortfolioFixture()
  t.after(fixture.cleanup)
  const { app, categories, events } = fixture
  assert.ok(EventItem.schema.indexes().some(([keys, options]) => keys.categoryId === 1 && keys.slug === 1 && options.unique))
  const publicApi = request(app)
  const client = request.agent(app)
  const categoriesPath = '/api/public/event-categories'
  const publicPath = `${categoriesPath}/weddings/items`
  const adminPath = '/api/admin/event-items'
  const mediaPath = '/api/admin/media'
  const initialCategories = await publicApi.get(categoriesPath).expect(200)
  assert.equal(initialCategories.body.data[0].eventCount, 1)
  await publicApi.post(adminPath).send({}).expect(401)
  await publicApi.post(`${mediaPath}/event-video`).attach('file', video, 'event.mp4').expect(401)
  const initialToken = (await client.get('/api/auth/csrf').expect(200)).body.data.token
  await client.post('/api/auth/login').set('x-csrf-token', initialToken).send({ email, password }).expect(200)
  const csrf = (await client.get('/api/auth/csrf').expect(200)).body.data.token
  await client.post(`${mediaPath}/event-photo`).attach('file', photo, 'cover.png').expect(403)
  await client.post(`${mediaPath}/event-photo`).set('x-csrf-token', csrf).attach('file', Buffer.from('invalid'), 'broken.png').expect(415)
  await client.post(`${mediaPath}/event-video`).set('x-csrf-token', csrf).attach('file', Buffer.from('invalid'), 'broken.mp4').expect(415)

  const upload = async (kind, name, bytes) => (await client.post(`${mediaPath}/event-${kind}`).set('x-csrf-token', csrf).attach('file', bytes, name).expect(201)).body.data.url
  const coverImage = await upload('photo', 'cover.png', photo)
  const first = await upload('photo', 'first.png', photo)
  const second = await upload('photo', 'second.png', photo)
  const videoUrl = await upload('video', 'event.mp4', video)
  await publicApi.get(coverImage).expect(404)
  await publicApi.get(videoUrl).expect(404)
  await client.get(coverImage).expect('Content-Type', /image\/png/).expect(200)
  await client.get(videoUrl).set('Range', 'bytes=0-11').expect('Content-Type', /video\/mp4/).expect(206)
  const staticBypass = await publicApi.get(`/uploads/.portfolio/${coverImage.split('/').pop()}`)
  assert.ok(staticBypass.status >= 400)
  const payload = {
    title: 'Portfolio Wedding', categoryId: String(categories[0]._id), location: 'Nagercoil',
    venue: 'Garden', status: 'draft', creationKey: crypto.randomUUID(), coverImage,
    galleryImages: [first, second], galleryCaptions: ['First', 'Second'],
    videos: [{ url: videoUrl, title: 'Highlights', thumbnail: coverImage }],
  }
  const create = (input) => client.post(adminPath).set('x-csrf-token', csrf).send(input)
  const created = (await create(payload).expect(201)).body.data
  const key = `${adminPath}/${created.id}`
  const eventPath = `${publicPath}/${created.slug}`
  assert.equal(created.isPublished, false)
  assert.equal((await create(payload).expect(200)).body.data.id, created.id)
  assert.equal(events.length, 2)
  const another = (await create({ ...payload, creationKey: crypto.randomUUID(), galleryImages: [], videos: [] }).expect(201)).body.data
  assert.equal(another.slug, `${created.slug}-2`)
  await create({ ...payload, creationKey: crypto.randomUUID(), videos: [{ url: 'javascript:alert(1)' }] }).expect(422)
  await publicApi.get(eventPath).expect(404)
  const edit = (body) => client.patch(key).set('x-csrf-token', csrf).send(body)
  await edit({ status: 'published' }).expect(200)
  await publicApi.get(coverImage).expect(200)
  await publicApi.get(videoUrl).set('Range', 'bytes=0-11').expect(206)
  const listing = await publicApi.get(`${publicPath}?location=Nagercoil`).expect(200)
  assert.deepEqual(listing.body.data.map(({ id }) => id), [created.id])
  const published = (await publicApi.get(eventPath).expect(200)).body.data
  assert.equal(published.venue, 'Garden')
  assert.deepEqual(published.galleryImages, [first, second])
  assert.deepEqual(published.videos.map(({ url }) => url), [videoUrl])
  assert.equal((await publicApi.get(categoriesPath).expect(200)).body.data[0].eventCount, 2)
  await edit({ location: 'Kanyakumari', galleryImages: [second, first], galleryCaptions: ['Second', 'First'] }).expect(200)
  const updated = (await publicApi.get(eventPath).expect(200)).body.data
  assert.equal(updated.location, 'Kanyakumari')
  assert.deepEqual(updated.galleryImages, [second, first])
  assert.deepEqual(updated.galleryCaptions, ['Second', 'First'])
  await edit({ status: 'unpublished' }).expect(200)
  await publicApi.get(eventPath).expect(404)
  await client.delete(key).set('x-csrf-token', csrf).expect(200)
  assert.equal((await client.get(key).expect(200)).body.data.status, 'archived')
  await edit({ status: 'draft' }).expect(200)
  await publicApi.get(`${publicPath}/existing-wedding`).expect(200)
  await publicApi.get(coverImage).expect(404)
  await client.get(coverImage).expect(200)
})
