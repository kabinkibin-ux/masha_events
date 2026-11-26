import { legacyDefaultImageAliases } from './defaultImageAssets.js'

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

  if (/^\/?(?:uploads|video-uploads)\//i.test(source)) {
    const cleanPath = `/${source.replace(/^\/+/, '')}`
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
