import { legacyDefaultImageAliases } from './defaultImageAssets.js'

const bundledTestimonialVideos = {
  '2a2e58ac-fe05-4d87-9636-50713ff7b578.mp4': '/videos/testimonials/testimonial-01.mp4',
  'cb510147-6f2d-4d75-9418-d4a10a42a28c.mp4': '/videos/testimonials/testimonial-02.mp4',
  '69aca85a-299d-4231-829d-766d2869a95f.mp4': '/videos/testimonials/testimonial-03.mp4',
  '106baefb-27b8-41f3-97f1-0fd4d58e11e5.mp4': '/videos/testimonials/testimonial-04.mp4',
}

export function resolveMediaUrl(value, apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api') {
  let source = typeof value === 'string'
    ? value.trim()
    : typeof value?.url === 'string'
      ? value.url.trim()
      : typeof value?.image === 'string'
        ? value.image.trim()
        : typeof value?.coverImage === 'string'
          ? value.coverImage.trim()
          : typeof value?.imageUrl === 'string'
            ? value.imageUrl.trim()
            : typeof value?.path === 'string'
              ? value.path.trim()
              : ''

  if (!source) return ''
  source = source.replace(/\\/g, '/')

  const legacyImage = legacyDefaultImageAliases[source] || legacyDefaultImageAliases[encodeURI(source)]
  if (legacyImage) return legacyImage
  if (/^(?:https?:)?\/\//i.test(source) || /^(?:data:image\/|blob:)/i.test(source)) return source

  if (/^\/?videos\/testimonials\//i.test(source)) {
    return `/${source.replace(/^\/+/, '')}`
  }

  if (source.startsWith('/api/public/event-media/')) {
    return `${apiBaseUrl.replace(/\/$/, '')}${source.slice(4)}`
  }

  if (/^\/?(?:uploads|video-uploads)\//i.test(source)) {
    const cleanPath = `/${source.replace(/^\/+/, '')}`
    const testimonialVideo = cleanPath.match(/^\/video-uploads\/([^/?#]+)/i)?.[1]?.toLowerCase()
    if (testimonialVideo && bundledTestimonialVideos[testimonialVideo]) {
      return bundledTestimonialVideos[testimonialVideo]
    }

    const origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin
    try {
      const apiOrigin = new URL(apiBaseUrl, origin).origin
      return new URL(cleanPath, apiOrigin).toString()
    } catch {
      return cleanPath
    }
  }

  if (!source.startsWith('/') && (source.startsWith('images/') || source.startsWith('assets/'))) {
    return `/${source}`
  }

  return source
}
