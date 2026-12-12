/** Public Cloudflare R2 media origin. Video files stay off Vercel and out of Git. */
export const MEDIA_ORIGIN = 'https://media.lesaneldad.com'

export function mediaUrl(objectPath: string) {
  const path = objectPath.replace(/^\/+/, '')
  return `${MEDIA_ORIGIN}/${path.split('/').map((segment) => encodeURIComponent(segment)).join('/')}`
}

export function mimeFromVideoUrl(url: string) {
  const clean = url.split('?')[0]?.toLowerCase() ?? ''
  if (clean.endsWith('.mp4') || clean.endsWith('.m4v')) return 'video/mp4'
  if (clean.endsWith('.webm')) return 'video/webm'
  if (clean.endsWith('.mov') || clean.endsWith('.qt')) return 'video/quicktime'
  if (clean.endsWith('.m3u8')) return 'application/vnd.apple.mpegurl'
  return undefined
}
