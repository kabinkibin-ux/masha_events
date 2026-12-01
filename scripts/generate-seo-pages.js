import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePageMetadata, SITE_ORIGIN, SOCIAL_IMAGE_PATH, STATIC_SEO_PATHS } from '../src/seo.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const template = await readFile(path.join(dist, 'index.html'), 'utf8')
const heroPoster = path.join(root, 'src', 'assets', 'hero-poster.webp')

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function renderPage(pathname) {
  const metadata = resolvePageMetadata(pathname)
  const canonicalUrl = `${SITE_ORIGIN}${pathname === '/' ? '/' : pathname}`
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metadata.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, metadata.description
      ? `<meta name="description" content="${escapeHtml(metadata.description)}" />`
      : '')
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${metadata.noindex ? 'noindex,nofollow' : 'index,follow'}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, metadata.noindex
      ? ''
      : `<link rel="canonical" href="${canonicalUrl}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(metadata.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, metadata.description
      ? `<meta property="og:description" content="${escapeHtml(metadata.description)}" />`
      : '')
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${canonicalUrl}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${SITE_ORIGIN}${SOCIAL_IMAGE_PATH}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(metadata.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, metadata.description
      ? `<meta name="twitter:description" content="${escapeHtml(metadata.description)}" />`
      : '')
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${SITE_ORIGIN}${SOCIAL_IMAGE_PATH}" />`)

  if (metadata.noindex) {
    html = html.replace(/<meta property="og:type" content="[^"]*"\s*\/?>/i, '')
      .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/i, '')
      .replace(/<meta name="twitter:card" content="[^"]*"\s*\/?>/i, '')
  }
  return html
}

await copyFile(heroPoster, path.join(dist, 'og-image.webp'))

for (const pathname of STATIC_SEO_PATHS) {
  const outputDirectory = pathname === '/'
    ? dist
    : path.join(dist, pathname.slice(1))
  await mkdir(outputDirectory, { recursive: true })
  await writeFile(path.join(outputDirectory, 'index.html'), renderPage(pathname), 'utf8')
}

console.info(`Generated static SEO documents for ${STATIC_SEO_PATHS.length} routes.`)
