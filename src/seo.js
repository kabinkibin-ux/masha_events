import { eventCategories } from './services/eventCategories.js'

export const SITE_ORIGIN = 'https://mashaevents.com'
export const SOCIAL_IMAGE_PATH = '/og-image.webp'

export const PUBLIC_SEO_PAGES = {
  '/': {
    title: 'Masha Catering & Events | Catering for Every Celebration',
    description: 'Discover Masha Catering & Events for weddings, corporate events and private celebrations, with thoughtfully prepared menus and professional hospitality.',
  },
  '/about': {
    title: 'About Us | Masha Catering & Events',
    description: 'Learn about Masha Catering & Events and the culinary team behind its catering and hospitality experiences.',
  },
  '/services': {
    title: 'Catering Services | Masha Catering & Events',
    description: 'Explore catering for weddings, corporate events, engagements, birthdays, baby showers and housewarmings.',
  },
  '/packages': {
    title: 'Catering Packages | Masha Catering & Events',
    description: 'Compare Masha Catering & Events packages and choose the right menu and service for your celebration.',
  },
  '/customization': {
    title: 'Customize Your Event | Masha Catering & Events',
    description: 'Build a sample event menu and service plan with a live estimate from Masha Catering & Events.',
  },
  '/menu': {
    title: 'Menu | Masha Catering & Events',
    description: 'Browse vegetarian, non-vegetarian, event and dessert menus from Masha Catering & Events.',
  },
  '/events': {
    title: 'Events | Masha Catering & Events',
    description: 'Explore Masha event galleries and catering for weddings, birthday celebrations, corporate and private events.',
  },
  '/book-event': {
    title: 'Book an Event | Masha Catering & Events',
    description: 'Share your event details with Masha Catering & Events to enquire about catering and event arrangements.',
  },
  '/contact': {
    title: 'Contact Us | Masha Catering & Events',
    description: 'Contact Masha Catering & Events to discuss catering for a wedding, corporate event or private celebration.',
  },
  '/events/weddings/wedding-reception': {
    title: 'Wedding Reception | Masha Catering & Events',
    description: 'A graceful reception with a thoughtfully planned menu, elegant table settings, and attentive hospitality for every guest.',
  },
  '/events/weddings/wedding-celebration': {
    title: 'Wedding Celebration | Masha Catering & Events',
    description: 'Bring family and friends together for a memorable celebration with fresh cuisine and polished event service.',
  },
  '/events/corporate-events/corporate-gala-dinner': {
    title: 'Corporate Gala Dinner | Masha Catering & Events',
    description: 'An elevated dining experience with polished buffet service and seamless coordination for your company celebration.',
  },
  '/events/corporate-events/conference-catering': {
    title: 'Conference Catering | Masha Catering & Events',
    description: 'Keep meetings and conferences running smoothly with well-timed refreshments and satisfying meals for every guest.',
  },
  '/events/private-events/garden-celebration': {
    title: 'Garden Celebration | Masha Catering & Events',
    description: 'Gather with family and friends over freshly prepared food, warm service, and an inviting garden setup.',
  },
  '/events/private-events/private-gathering': {
    title: 'Private Gathering | Masha Catering & Events',
    description: 'A relaxed menu and thoughtful hosting details make it easy to enjoy time with the people closest to you.',
  },
  '/events/birthday-parties/milestone-birthday-party': {
    title: 'Milestone Birthday Party | Masha Catering & Events',
    description: 'Celebrate a special year with a festive menu, a beautiful dessert table, and thoughtful details for every age.',
  },
  '/events/birthday-parties/birthday-dessert-table': {
    title: 'Birthday Dessert Table | Masha Catering & Events',
    description: 'Finish the celebration on a sweet note with a colorful spread of cakes and freshly prepared treats.',
  },
  '/events/social-events/evening-garden-reception': {
    title: 'Evening Garden Reception | Masha Catering & Events',
    description: 'Enjoy a relaxed gathering with delicious bites, welcoming service, and a charming outdoor setting.',
  },
  '/events/social-events/social-celebration': {
    title: 'Social Celebration | Masha Catering & Events',
    description: 'Bring guests together over a generous menu and attentive service, tailored to the spirit of your occasion.',
  },
  '/events/premium-catering/signature-buffet-experience': {
    title: 'Signature Buffet Experience | Masha Catering & Events',
    description: 'A curated selection of freshly prepared dishes presented with refined service for your special occasion.',
  },
  '/events/premium-catering/chef-curated-dinner': {
    title: 'Chef-Curated Dinner | Masha Catering & Events',
    description: 'Thoughtful courses, elegant presentation, and attentive hospitality create a memorable dining experience.',
  },
}

export const STATIC_SEO_PATHS = [
  ...Object.keys(PUBLIC_SEO_PAGES),
  ...eventCategories.map(({ slug }) => `/events/${slug}`),
  '/admin',
]

function normalizePath(pathname) {
  const path = String(pathname || '/').split(/[?#]/, 1)[0]
  if (!path || path === '/') return '/'
  return `/${path.replace(/^\/+|\/+$/g, '')}`
}

function titleFromSlug(slug) {
  return decodeURIComponent(slug)
    .split('-')
    .filter(Boolean)
    .map((word) => `${word[0].toUpperCase()}${word.slice(1)}`)
    .join(' ')
}

export function resolvePageMetadata(pathname) {
  const path = normalizePath(pathname)
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { title: 'Admin | Masha Catering & Events', description: '', noindex: true }
  }

  if (PUBLIC_SEO_PAGES[path]) return { ...PUBLIC_SEO_PAGES[path], noindex: false }

  const categoryPath = path.match(/^\/events\/([^/]+)$/)
  if (categoryPath) {
    const category = eventCategories.find(({ slug }) => slug === categoryPath[1])
    if (category) {
      return {
        title: `${category.title} | Masha Catering & Events`,
        description: `Explore ${category.title.toLowerCase()} catering and event experiences from Masha Catering & Events.`,
        noindex: false,
      }
    }
  }

  const eventPath = path.match(/^\/events\/([^/]+)\/([^/]+)$/)
  if (eventPath) {
    const eventTitle = titleFromSlug(eventPath[2])
    return {
      title: `${eventTitle} | Masha Catering & Events`,
      description: `Explore event details for ${eventTitle} from Masha Catering & Events.`,
      noindex: false,
    }
  }

  return {
    title: 'Page not found | Masha Catering & Events',
    description: '',
    noindex: true,
  }
}

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!content) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.setAttribute('content', content)
}

export function applyPageMetadata(pathname, overrides = {}) {
  const path = normalizePath(pathname)
  const metadata = { ...resolvePageMetadata(path), ...overrides }
  const canonicalUrl = `${SITE_ORIGIN}${path === '/' ? '/' : path}`

  document.title = metadata.title
  setMeta('name', 'description', metadata.description)
  setMeta('name', 'robots', metadata.noindex ? 'noindex,nofollow' : 'index,follow')
  setMeta('property', 'og:title', metadata.title)
  setMeta('property', 'og:description', metadata.description)
  setMeta('property', 'og:type', 'website')
  setMeta('property', 'og:url', canonicalUrl)
  setMeta('property', 'og:image', `${SITE_ORIGIN}${SOCIAL_IMAGE_PATH}`)
  setMeta('property', 'og:image:alt', 'Masha Catering & Events')
  setMeta('name', 'twitter:card', 'summary_large_image')
  setMeta('name', 'twitter:title', metadata.title)
  setMeta('name', 'twitter:description', metadata.description)
  setMeta('name', 'twitter:image', `${SITE_ORIGIN}${SOCIAL_IMAGE_PATH}`)

  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (metadata.noindex) {
    canonical?.remove()
  } else {
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.append(canonical)
    }
    canonical.href = canonicalUrl
  }

  return metadata
}
