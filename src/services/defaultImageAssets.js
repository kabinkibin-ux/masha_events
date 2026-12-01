export const eventCategoryImages = Object.freeze({
  weddings: '/images/event-categories/weddings.webp',
  'corporate-events': '/images/event-categories/corporate-events.webp',
  'private-events': '/images/event-categories/private-events.jpg',
  'birthday-parties': '/images/event-categories/birthday-parties.jpg',
})

export const serviceImages = Object.freeze({
  'wedding-events': '/images/services/wedding-events.jpg',
  'corporate-events': '/images/services/corporate-events.jpg',
  engagement: '/images/services/engagement.jpg',
  'birthday-party': '/images/services/birthday-party.jpg',
  'baby-shower': '/images/services/baby-shower.jpg',
  housewarming: '/images/services/housewarming.jpg',
})

export const legacyEventCategoryImages = Object.freeze({
  weddings: encodeURI('/src/assets/gallery/Golden Garden Wedding Reception-5.png'),
  'corporate-events': '/src/assets/gallery/gallery-left-landscape.png',
  'private-events': '/src/assets/gallery/canapes.jpg',
  'birthday-parties': '/src/assets/gallery/birthday-party.jpg',
})

export const legacyServiceImages = Object.freeze({
  'wedding-events': '/src/assets/gallery/wedding-stage.jpg',
  'corporate-events': '/src/assets/showcase/showcase-banquet.jpg',
  engagement: '/src/assets/gallery/wedding-entrance.jpg',
  'birthday-party': '/src/assets/gallery/birthday-party.jpg',
  'baby-shower': '/src/assets/gallery/baby-shower.jpg',
})

export const legacyDefaultImageAliases = Object.freeze({
  '/images/event-categories/weddings.png': eventCategoryImages.weddings,
  '/images/event-categories/corporate-events.png': eventCategoryImages['corporate-events'],
  ...Object.fromEntries(Object.keys(legacyEventCategoryImages).map((slug) => [
    legacyEventCategoryImages[slug],
    eventCategoryImages[slug],
  ])),
  ...Object.fromEntries(Object.keys(legacyServiceImages).map((slug) => [
    legacyServiceImages[slug],
    serviceImages[slug],
  ])),
})
