import { categoryPath, itemPath, staticPaths, topicPath } from '../src/content/routes.ts'
import { type ContentSource, isPublic, publicItems, resolvePath, visibleCategories, visibleTopics } from '../src/content/rules.ts'
import type { ContentIssue } from '../src/content/validate.ts'
import { siteSettings } from '../src/data/siteSettings.ts'

export const siteOrigin = siteSettings.url
export const sitemapNamespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'
export const sitemapUrl = `${siteOrigin}/sitemap.xml`
/** Live pages that must stay out of the sitemap (internal search results). */
export const unlistedPaths: ReadonlySet<string> = new Set(['/search'])

const maxUrls = 50_000
const maxBytes = 50 * 1024 * 1024

interface XmlElement {
  name: string
  attributes: Record<string, string>
  children: XmlElement[]
  text: string
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const strayAmpersand = /&(?!(?:#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);)/
const name = '[A-Za-z_][\\w.:-]*'
const attribute = `${name}\\s*=\\s*(?:"[^"<]*"|'[^'<]*')`
const token = new RegExp(
  `<!--[\\s\\S]*?-->|<\\/(${name})\\s*>|<(${name})((?:\\s+${attribute})*)\\s*(\\/?)>|<|[^<]+`,
  'y',
)

function decodeText(raw: string, at: number) {
  if (strayAmpersand.test(raw)) throw new Error(`unescaped "&" at offset ${at}`)
  return raw.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-z]+);/g, (_, ref: string) => {
    if (ref[0] !== '#') return entities[ref]
    return String.fromCodePoint(ref[1] === 'x' ? parseInt(ref.slice(2), 16) : Number(ref.slice(1)))
  })
}

function parseAttributes(raw: string, at: number) {
  const attributes: Record<string, string> = {}
  for (const [, key, double, single] of raw.matchAll(new RegExp(`(${name})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'g'))) {
    if (key in attributes) throw new Error(`duplicate attribute "${key}" at offset ${at}`)
    attributes[key] = decodeText(double ?? single, at)
  }
  return attributes
}

/** Strict well-formedness parser for the element/text subset a sitemap uses. */
export function parseXml(text: string): XmlElement {
  const head = /^<\?xml\s+version="1\.0"\s+encoding="UTF-8"\s*\?>/.exec(text)
  if (!head) throw new Error('missing or invalid XML declaration (expected version="1.0" encoding="UTF-8")')
  const stack: XmlElement[] = []
  let root: XmlElement | undefined
  token.lastIndex = head[0].length

  while (token.lastIndex < text.length) {
    const at = token.lastIndex
    const [whole, closing, opening, rawAttributes, selfClosing] = token.exec(text)!
    if (whole.startsWith('<!--')) continue
    if (whole === '<') throw new Error(`malformed markup at offset ${at}`)
    if (closing) {
      const open = stack.pop()
      if (open?.name !== closing) throw new Error(`unexpected </${closing}> at offset ${at}`)
      continue
    }
    if (opening) {
      if (!stack.length && root) throw new Error(`second root element <${opening}> at offset ${at}`)
      const element: XmlElement = { name: opening, attributes: parseAttributes(rawAttributes, at), children: [], text: '' }
      if (stack.length) stack[stack.length - 1].children.push(element)
      else root = element
      if (!selfClosing) stack.push(element)
      continue
    }
    const value = decodeText(whole, at)
    if (stack.length) stack[stack.length - 1].text += value
    else if (value.trim()) throw new Error(`text outside the root element at offset ${at}`)
  }

  if (stack.length) throw new Error(`unclosed <${stack[stack.length - 1].name}>`)
  if (!root) throw new Error('no root element')
  return root
}

export function sitemapLoc(path: string) {
  return `${siteOrigin}${encodeURI(path)}`
}

/** Every live, non-empty public page that belongs in the sitemap, in display order. */
export function expectedSitemapPaths(source: ContentSource) {
  const candidates = [
    ...Object.keys(staticPaths),
    ...visibleCategories(source).flatMap((category) => [
      categoryPath(category),
      ...visibleTopics(source, category.id).map((topic) => topicPath(category, topic)),
    ]),
    ...publicItems(source).map(itemPath),
  ]
  return candidates.filter((path) => !unlistedPaths.has(path) && resolvePath(path, source).ok)
}

function unreachableCode(path: string, encodedPath: string, source: ContentSource) {
  const resolution = resolvePath(encodedPath, source)
  if (resolution.ok) return undefined
  if (resolution.reason === 'route-not-live') return 'pending-route'
  if (source.items.some((item) => itemPath(item) === path && !isPublic(item, source))) return 'draft-url'
  if (resolution.reason === 'empty') return 'hidden-section'
  return 'broken-url'
}

export interface SitemapReport {
  issues: ContentIssue[]
  locs: string[]
  expected: string[]
}

export function checkSitemap(bytes: Uint8Array, source: ContentSource): SitemapReport {
  const issues: ContentIssue[] = []
  const error = (code: string, message: string, ref?: string) => issues.push({ level: 'error', code, message, ref })
  const locs: string[] = []
  const expected = expectedSitemapPaths(source)
  const report = () => ({ issues, locs, expected })

  if (bytes.length > maxBytes) error('sitemap-too-large', `sitemap exceeds ${maxBytes} bytes`)
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    error('encoding', 'sitemap is not valid UTF-8')
    return report()
  }
  if (text.charCodeAt(0) === 0xfeff) {
    error('encoding', 'sitemap starts with a byte-order mark')
    text = text.slice(1)
  }

  let root: XmlElement
  try {
    root = parseXml(text)
  } catch (failure) {
    error('xml-syntax', (failure as Error).message)
    return report()
  }

  if (root.name !== 'urlset') error('xml-structure', `root element is <${root.name}>, expected <urlset>`)
  if (root.attributes.xmlns !== sitemapNamespace) error('xml-namespace', `<urlset> must declare xmlns="${sitemapNamespace}"`)
  if (root.text.trim()) error('xml-structure', '<urlset> contains stray text')
  if (root.children.length > maxUrls) error('sitemap-too-many-urls', `sitemap lists more than ${maxUrls} URLs`)

  const seen = new Set<string>()
  for (const entry of root.children) {
    if (entry.name !== 'url') {
      error('xml-structure', `<urlset> may only contain <url>, found <${entry.name}>`)
      continue
    }
    for (const child of entry.children) {
      if (child.name === 'lastmod') error('lastmod', 'remove <lastmod>: the catalog has no dates to report', child.text.trim())
      else if (child.name !== 'loc') error('xml-structure', `<url> may only contain <loc>, found <${child.name}>`)
    }
    const locElements = entry.children.filter((child) => child.name === 'loc')
    if (locElements.length !== 1 || entry.text.trim()) {
      error('xml-structure', 'each <url> needs exactly one <loc> and no stray text')
      continue
    }

    const loc = locElements[0].text
    locs.push(loc)
    if (loc !== loc.trim() || !loc) {
      error('loc-invalid', 'remove whitespace around <loc>', loc)
      continue
    }
    if (/[^\x21-\x7e]/.test(loc)) {
      error('loc-not-escaped', 'non-ASCII characters (including Arabic) must be percent-encoded as UTF-8', loc)
      continue
    }
    let url: URL
    try {
      url = new URL(loc)
    } catch {
      error('loc-invalid', 'not an absolute URL', loc)
      continue
    }
    if (url.origin !== siteOrigin) {
      error('loc-domain', `must use the canonical origin ${siteOrigin}`, loc)
      continue
    }
    if (url.search || url.hash) error('loc-not-canonical', 'canonical URLs carry no query string or fragment', loc)
    if (url.href !== loc) error('loc-not-canonical', `normalizes to ${url.href}`, loc)

    let path: string
    try {
      path = decodeURIComponent(url.pathname)
    } catch {
      error('loc-invalid', 'malformed percent-encoding', loc)
      continue
    }
    if (path !== '/' && path.endsWith('/')) error('loc-not-canonical', 'remove the trailing slash', loc)
    if (seen.has(path)) error('duplicate-url', `listed more than once: ${path}`, loc)
    seen.add(path)
    if (unlistedPaths.has(path)) error('unlisted-page', `${path} is a live page but must not be listed`, loc)

    const code = unreachableCode(path, url.pathname, source)
    if (code === 'pending-route') error(code, `route is not live yet: ${path}`, loc)
    if (code === 'draft-url') error(code, `points to unpublished content: ${path}`, loc)
    if (code === 'hidden-section') error(code, `section is hidden because it has no published content: ${path}`, loc)
    if (code === 'broken-url') error(code, `does not resolve to a page: ${path}`, loc)
  }

  for (const path of expected) {
    if (!seen.has(path)) error('missing-url', `public page missing from sitemap: ${path}`, sitemapLoc(path))
  }
  return report()
}

export function checkRobots(text: string): ContentIssue[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim())
  const sitemaps = lines.filter((line) => /^sitemap:/i.test(line)).map((line) => line.replace(/^sitemap:\s*/i, ''))
  const issues: ContentIssue[] = []
  if (!sitemaps.includes(sitemapUrl)) {
    issues.push({ level: 'error', code: 'robots-sitemap', message: `robots.txt must reference ${sitemapUrl}` })
  }
  for (const value of sitemaps.filter((entry) => entry !== sitemapUrl)) {
    issues.push({ level: 'error', code: 'robots-sitemap', message: `unexpected sitemap reference: ${value}` })
  }
  return issues
}
