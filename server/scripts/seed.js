import mongoose from 'mongoose'
import { getConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/database.js'
import { Category, MenuItem, Service, PricingPlan, Event, EventItem, Content } from '../src/models/index.js'

const categories = ['Veg', 'Non-Veg', 'Events', 'Desserts'].map((name, index) => ({
  name,
  slug: name.toLowerCase().replaceAll(' ', '-'),
  displayOrder: index,
  isPublished: true,
}))

const services = [
  {
    title: 'Wedding Events',
    description: 'Make your special day truly unforgettable with exquisite catering, elegant arrangements and exceptional hospitality.',
    action: 'PLAN YOUR WEDDING',
    modalDescription: 'Beautiful beginnings, thoughtfully planned.',
    details: ['Customized wedding menus', 'Wedding decorations', 'Dining arrangements', 'Guest hospitality'],
  },
  {
    title: 'Corporate Events',
    description: 'Professional catering and event solutions for business meetings, conferences and corporate celebrations, delivered with precision and elegance.',
    action: 'PLAN YOUR CORPORATE EVENT',
    modalDescription: 'Professional experiences, perfectly delivered.',
    details: ['Corporate catering menus', 'Conference arrangements', 'Buffet and refreshments', 'Professional guest service'],
  },
  {
    title: 'Engagement',
    description: 'Celebrate the beginning of your beautiful journey with elegant arrangements, delicious cuisine and memorable experiences.',
    action: 'PLAN YOUR ENGAGEMENT',
    modalDescription: 'Celebrate the beginning of forever.',
    details: ['Customized engagement menus', 'Ring ceremony arrangements', 'Floral decorations', 'Guest hospitality'],
  },
  {
    title: 'Birthday Party',
    description: 'Make every birthday special with delightful food, creative decorations and joyful celebrations for all ages.',
    action: 'PLAN YOUR BIRTHDAY',
    modalDescription: 'Make every birthday a beautiful memory.',
    details: ['Customized party menus', 'Theme decorations', 'Cake table arrangements', 'Guest dining service'],
  },
  {
    title: 'Baby Shower',
    description: 'Welcome a precious new beginning with beautiful decorations, thoughtfully prepared menus and heartwarming celebrations.',
    action: 'PLAN YOUR BABY SHOWER',
    modalDescription: 'A joyful celebration of new beginnings.',
    details: ['Traditional or customized menus', 'Baby shower decorations', 'Sweet and dessert arrangements', 'Family dining service'],
  },
  {
    title: 'Housewarming',
    description: 'Celebrate your new home with authentic flavours, traditional hospitality and memorable moments with family and friends.',
    action: 'PLAN YOUR HOUSEWARMING',
    modalDescription: 'Celebrate your new home with warmth.',
    details: ['Traditional catering menus', 'Floral arrangements', 'Dining setup', 'Family and guest hospitality'],
  },
].map((item, index) => ({
  ...item,
  slug: item.title.toLowerCase().replaceAll(' ', '-'),
  displayOrder: index,
  isPublished: true,
}))

const plans = [
  ['ESSENTIAL', 'Simple celebrations with delightful food.', ['Standard menu', 'Welcome drink', 'Main course', 'Basic dessert', 'Buffet service'], 299],
  ['CLASSIC', 'Traditional flavours and elegant dining.', ['Customized menu', 'Welcome drinks', 'Starters & main course', 'Dessert selection', 'Professional service'], 499],
  ['PREMIUM', 'An exceptional culinary experience.', ['Premium menu', 'Multiple starters', 'Live food counter', 'Premium desserts', 'Elegant dining setup'], 799],
  ['LUXURY', 'A complete premium celebration.', ['Exclusive customized menu', 'Premium beverages', 'Multiple live food counters', 'Luxury dining setup', 'Dedicated service team'], 1199],
].map(([name, description, inclusions, price], index) => ({
  name,
  slug: name.toLowerCase(),
  description,
  inclusions,
  price,
  priceLabel: `₹${price}`,
  currency: 'INR',
  unit: 'Per person',
  displayOrder: index,
  isPublished: true,
}))

const events = [
  ['Weddings', 'An outdoor wedding reception with a floral arch and elegant dining tables'],
  ['Corporate Events', 'A refined banquet table prepared for a formal event'],
  ['Private Events', 'Carefully prepared canapes for a private celebration'],
  ['Birthday Parties', 'A colorful birthday celebration with cake and decorations'],
].map(([title, description], index) => ({
  title,
  slug: title.toLowerCase().replaceAll(' ', '-'),
  category: title,
  description,
  displayOrder: index,
  isPublished: true,
}))

const eventItemsByCategory = {
  weddings: [
    {
      title: 'Garden Wedding Reception',
      slug: 'garden-wedding-reception',
      shortDescription: 'An elegant outdoor reception with a seasonal menu and warm, attentive service.',
      description: 'Bring family and friends together for an open-air celebration with beautifully presented dishes, welcoming hospitality, and thoughtful details throughout the evening.',
      coverImage: '/images/event-categories/weddings.png',
    },
    {
      title: 'Intimate Wedding Dinner',
      slug: 'intimate-wedding-dinner',
      shortDescription: 'A personal celebration centered on a carefully planned dinner and meaningful moments.',
      description: 'Create a relaxed dinner for your closest guests with a customized menu, graceful table service, and a setting that keeps the focus on the occasion.',
      coverImage: '/images/services/wedding-events.jpg',
    },
  ],
  'corporate-events': [
    {
      title: 'Corporate Gala Dinner',
      slug: 'corporate-gala-dinner',
      shortDescription: 'A refined dinner experience with polished service for company celebrations.',
      description: 'Welcome colleagues and partners to an organized dining experience with a considered menu, professional service, and smooth event coordination.',
      coverImage: '/images/event-categories/corporate-events.png',
    },
    {
      title: 'Conference Catering',
      slug: 'conference-catering',
      shortDescription: 'Well-timed refreshments and meals to keep a busy conference running smoothly.',
      description: 'Plan convenient breaks and satisfying meals for attendees, with service arranged around your conference schedule and venue.',
      coverImage: '/images/services/corporate-events.jpg',
    },
  ],
  'private-events': [
    {
      title: 'Family Garden Gathering',
      slug: 'family-garden-gathering',
      shortDescription: 'A relaxed garden gathering with generous food and thoughtful hosting.',
      description: 'Enjoy time with family and friends while the menu, dining setup, and attentive service help make the gathering easy to host.',
      coverImage: '/images/event-categories/private-events.jpg',
    },
    {
      title: 'Housewarming Celebration',
      slug: 'housewarming-celebration',
      shortDescription: 'Celebrate a new home with familiar flavours and welcoming hospitality.',
      description: 'Share your new home with loved ones over a customized menu and a comfortable dining setup prepared for your guests.',
      coverImage: '/images/services/housewarming.jpg',
    },
  ],
  'birthday-parties': [
    {
      title: 'Milestone Birthday Party',
      slug: 'milestone-birthday-party',
      shortDescription: 'A festive menu and cheerful details for a birthday worth celebrating.',
      description: 'Bring guests together for a memorable birthday with food and service planned around the age, theme, and style of your celebration.',
      coverImage: '/images/event-categories/birthday-parties.jpg',
    },
    {
      title: 'Birthday Dessert Table',
      slug: 'birthday-dessert-table',
      shortDescription: 'A colorful dessert spread to finish the celebration on a sweet note.',
      description: 'Add a welcoming dessert display with a selection of treats arranged to complement your party menu and celebration.',
      coverImage: '/images/services/birthday-party.jpg',
    },
  ],
}

const menuItemsByCategory = {
  veg: [
    {
      name: 'Paneer Tikka',
      slug: 'paneer-tikka',
      description: 'Marinated paneer grilled with peppers and a fragrant blend of spices.',
      foodType: 'veg',
      price: 220,
      unit: 'plate',
      image: '/images/event-categories/private-events.jpg',
    },
    {
      name: 'Vegetable Biryani',
      slug: 'vegetable-biryani',
      description: 'Fragrant basmati rice layered with seasonal vegetables and warming spices.',
      foodType: 'veg',
      price: 220,
      unit: 'plate',
      image: '/images/menu/biryani.jpg',
    },
    {
      name: 'Garden Fresh Salad',
      slug: 'garden-fresh-salad',
      description: 'A crisp selection of fresh greens and vegetables with a light house dressing.',
      foodType: 'vegan',
      price: 110,
      unit: 'plate',
      image: '/images/services/housewarming.jpg',
    },
  ],
  'non-veg': [
    {
      name: 'Chicken Biryani',
      slug: 'chicken-biryani',
      description: 'Aromatic basmati rice cooked with tender chicken and traditional spices.',
      foodType: 'non-veg',
      price: 320,
      unit: 'plate',
      image: '/images/menu/biryani.jpg',
    },
    {
      name: 'Pepper Chicken Curry',
      slug: 'pepper-chicken-curry',
      description: 'Tender chicken simmered in a rich, pepper-forward curry.',
      foodType: 'non-veg',
      price: 280,
      unit: 'plate',
      image: '/images/services/corporate-events.jpg',
    },
    {
      name: 'Grilled Chicken Platter',
      slug: 'grilled-chicken-platter',
      description: 'Seasoned grilled chicken served with fresh sides for a satisfying main course.',
      foodType: 'non-veg',
      price: 340,
      unit: 'plate',
      image: '/images/services/wedding-events.jpg',
    },
  ],
  events: [
    {
      name: 'Welcome Canapés',
      slug: 'welcome-canapes',
      description: 'A selection of bite-sized savoury starters for guests to enjoy on arrival.',
      foodType: 'other',
      price: 160,
      unit: 'guest',
      image: '/images/event-categories/private-events.jpg',
    },
    {
      name: 'Celebration Buffet',
      slug: 'celebration-buffet',
      description: 'A flexible buffet selection designed for sharing at weddings and celebrations.',
      foodType: 'other',
      price: 650,
      unit: 'guest',
      image: '/images/event-categories/weddings.png',
    },
  ],
  desserts: [
    {
      name: 'Chocolate Celebration Cake',
      slug: 'chocolate-celebration-cake',
      description: 'A rich chocolate cake prepared for birthdays and special gatherings.',
      foodType: 'other',
      price: 1200,
      unit: 'kg',
      image: '/images/event-categories/birthday-parties.jpg',
    },
    {
      name: 'Fresh Fruit Pastry Selection',
      slug: 'fresh-fruit-pastry-selection',
      description: 'A colorful assortment of fruit-topped pastries for a light, sweet finish.',
      foodType: 'other',
      price: 180,
      unit: 'plate',
      image: '/images/services/birthday-party.jpg',
    },
  ],
}

async function upsertBySlug(Model, items) {
  for (const item of items) {
    await Model.updateOne({ slug: item.slug }, { $setOnInsert: item }, { upsert: true, runValidators: true })
  }
}

async function seedEventItems() {
  for (const [categorySlug, items] of Object.entries(eventItemsByCategory)) {
    const category = await Event.findOne({ slug: categorySlug }).select('_id').lean()
    if (!category) throw new Error(`Could not find seeded event category "${categorySlug}"`)
    for (const [displayOrder, item] of items.entries()) {
      await EventItem.updateOne(
        { categoryId: category._id, slug: item.slug },
        { $setOnInsert: { ...item, categoryId: category._id, isPublished: true, displayOrder } },
        { upsert: true, runValidators: true },
      )
    }
  }
}

async function seedMenuItems() {
  for (const [categorySlug, items] of Object.entries(menuItemsByCategory)) {
    const category = await Category.findOne({ slug: categorySlug }).select('_id').lean()
    if (!category) throw new Error(`Could not find seeded menu category "${categorySlug}"`)
    for (const [displayOrder, item] of items.entries()) {
      await MenuItem.updateOne(
        { slug: item.slug },
        { $setOnInsert: {
          ...item,
          categoryId: category._id,
          isAvailable: true,
          isPublished: true,
          displayOrder,
        } },
        { upsert: true, runValidators: true },
      )
    }
  }
}

async function main() {
  const config = getConfig()
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before seeding')
  if (!(await connectDatabase(config))) throw new Error('Could not connect to MongoDB; seed was not applied')
  await upsertBySlug(Category, categories)
  await seedMenuItems()
  await upsertBySlug(Service, services)
  await upsertBySlug(PricingPlan, plans)
  await upsertBySlug(Event, events)
  await seedEventItems()
  const content = [
    ['home.who.heading', 'Who We Are', 'MASHA\nPROFESSIONAL\nCATERING TEAMS'],
    ['home.about.heading', 'The Masha Culinary Team', 'THE MASHA\nCULINARY TEAM'],
    ['home.about.description', 'About Masha', 'At Masha Catering & Events, we create memorable dining experiences through exceptional cuisine, thoughtful details and professional hospitality.'],
    ['home.gallery.heading', 'Our Gallery', 'OUR GALLERY'],
    ['home.gallery.subtitle', 'Gallery introduction', 'Celebrations, Gatherings and Memorable Moments.'],
    ['home.menu.heading', 'Discover Our Menu', 'DISCOVER\nOUR MENU'],
    ['home.menu.description', 'Menu introduction', 'Curated culinary experiences for every occasion, from intimate gatherings to grand celebrations.'],
    ['home.events.heading', 'Events We Cater', 'EVENTS WE CATER'],
    ['home.reviews.heading', 'Client Reviews', 'What Our Clients Say About Us.'],
    ['home.reviews.description', 'Reviews introduction', 'Real experiences from the people who celebrated with Masha.'],
    ['home.contact.heading', 'Plan Your Next Event', "Let's Plan Your\nNext Event."],
    ['home.contact.description', 'Contact introduction', 'Have an event in mind? We’d love to hear from you. Whether it’s a wedding, birthday, corporate gathering or a special celebration, our team is here to make it memorable.'],
    ['home.contact.followup', 'Contact follow-up', 'Share your details, and we’ll get back to you shortly with the best arrangements.'],
    ['about.story.heading', 'Catering Crafted for Every Occasion', 'Catering Crafted for Every Occasion'],
    ['about.story.paragraphs', 'Our Story', [
      'At Masha Catering & Events, our story is built around a simple passion: bringing people together through exceptional food and heartfelt hospitality.',
      'What began with a love for creating memorable dining experiences continues to inspire the care we put into every celebration. From intimate family gatherings to grand weddings and corporate events, we focus on thoughtful preparation, quality ingredients and attentive service.',
      'For us, catering is more than serving food. It’s about creating moments people will remember.',
    ].join('\n\n')],
    ['about.founder.heading', 'The Vision Behind Masha', 'The Vision\nBehind Masha.'],
    ['about.founder.description', 'Our Founder', 'A passion for food, a commitment to quality and a vision to create memorable celebrations led to the birth of Masha Catering & Events.'],
    ['about.passion.heading', 'A World of Flavors, Crafted with Care.', 'A World of Flavors, Crafted with Care.'],
    ['about.passion.description', 'Our Passion', 'Every memorable celebration begins with exceptional food. At Masha Catering & Events, we combine thoughtful preparation, creative presentation and attentive service to create dining experiences that bring people together.'],
    ['services.intro', 'Crafting Memorable Celebrations', 'Crafting Memorable\nCelebrations'],
    ['menu.intro', 'Curated Menus for Every Occasion', 'Curated Menus\nfor Every Occasion.'],
    ['events.intro', 'Events introduction', 'Celebrations we cater with care and taste.'],
    ['booking.intro', 'Booking introduction', 'Share your event details and our team will get in touch to plan your celebration.'],
    ['booking.intro.details', 'Booking details', 'From elegant weddings and corporate gatherings to birthdays and intimate family celebrations, Masha Catering & Events brings thoughtfully prepared food and warm hospitality to every occasion.'],
  ].map(([key, title, value]) => ({
    updateOne: {
      filter: { key },
      update: { $setOnInsert: { key, title, value, image: '', altText: '', isPublished: true } },
      upsert: true,
    },
  }))
  await Content.bulkWrite(content)
  console.info('Idempotent seed complete. Existing records were preserved; illustrative menu and event examples were added only when missing.')
}

main()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect()
  })
