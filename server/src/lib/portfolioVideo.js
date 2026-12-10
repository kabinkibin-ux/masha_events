const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'])
const videoId = /^[A-Za-z0-9_-]{11}$/

export function portfolioVideoSource(value) {
  const url = typeof value === 'string' ? value.trim() : ''
  if (/^\/api\/public\/event-media\/video\/[0-9a-f-]{36}\.(mp4|webm)$/i.test(url)) return { src: url }
  if (/^\/video-uploads\/[0-9a-f-]{36}\.(mp4|webm)$/i.test(url)) return { src: url }
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null
    const parts = parsed.pathname.split('/').filter(Boolean)
    const shortLink = parsed.hostname === 'youtu.be'
    if (shortLink || youtubeHosts.has(parsed.hostname)) {
      const id = shortLink ? parts[0] : parts[0] === 'watch' ? parsed.searchParams.get('v')
        : ['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : ''
      if (!videoId.test(id || '')) return null
      return {
        embed: `https://www.youtube-nocookie.com/embed/${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      }
    }
    if (/\.(mp4|webm)$/i.test(parsed.pathname)) return { src: parsed.href }
  } catch {
    return null
  }
  return null
}
