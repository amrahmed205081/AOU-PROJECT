import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { ContentSource } from '../src/content/rules.ts'
import { contentSource } from '../src/content/selectors.ts'
import { articles } from '../src/data/articles.ts'
import type { Category, VideoContent } from '../src/types/content.ts'
import { checkRobots, checkSitemap, expectedSitemapPaths, sitemapLoc } from './sitemap.ts'

const encoder = new TextEncoder()
const urlset = (body: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
const entries = (paths: string[]) => paths.map((path) => `  <url><loc>${sitemapLoc(path)}</loc></url>`).join('\n')
const codesFor = (xml: string | Uint8Array, src: ContentSource = fixture) =>
  checkSitemap(typeof xml === 'string' ? encoder.encode(xml) : xml, src).issues.map((issue) => issue.code)

const cat = (id: string, slug = id): Category => ({ id, slug, name: id, description: id, image: '/x.webp' })
const video = (id: string, categoryId: string, extra: Partial<VideoContent> = {}): VideoContent => ({
  type: 'video',
  id,
  slug: id,
  title: id,
  summary: id,
  categoryId,
  cover: { src: '/c.webp', alt: 'alt' },
  featured: false,
  status: 'published',
  source: `https://media.example/${id}.mp4`,
  duration: null,
  ...extra,
})
const fixture: ContentSource = {
  categories: [cat('a'), cat('hidden'), cat('ar', 'أمثال-شعبية')],
  topics: [],
  items: [video('v1', 'a'), video('v2', 'ar'), video('v3', 'hidden', { status: 'draft' })],
}
const valid = expectedSitemapPaths(fixture)

test('the real sitemap and robots.txt pass every check', () => {
  const report = checkSitemap(readFileSync(new URL('../public/sitemap.xml', import.meta.url)), contentSource)
  assert.deepEqual(report.issues, [])
  assert.deepEqual(report.locs, report.expected.map(sitemapLoc))
  assert.equal(report.locs.length, 58)
  assert.deepEqual(checkRobots(readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')), [])
})

test('the real sitemap lists no drafts, hidden sections, search, or pending routes', () => {
  const paths = expectedSitemapPaths(contentSource)
  assert.ok(paths.includes('/category/شخصيات'))
  assert.ok(paths.includes('/category/حكم-وأمثال/أمثال-شعبية'))
  assert.ok(!paths.some((path) => path.includes('/category/أمثلة')))
  assert.ok(!paths.some((path) => /\/category\/[a-z]/.test(path)))
  assert.ok(!paths.includes('/search'))
  assert.ok(!paths.some((path) => path.startsWith('/video/') || path.startsWith('/infographic/')))
  assert.deepEqual(
    paths.filter((path) => path.startsWith('/article/')),
    articles.filter((article) => article.status === 'published').map((article) => `/article/${article.slug}`),
  )
  for (const article of articles.filter((entry) => entry.status !== 'published')) {
    assert.ok(codesFor(urlset(entries([...paths, `/article/${article.slug}`])), contentSource).includes('draft-url'))
  }
  assert.ok(codesFor(urlset(entries([...paths, '/category/شخصيات'])), contentSource).includes('duplicate-url'))
  assert.ok(codesFor(urlset(entries([...paths, '/category/proverbs'])), contentSource).includes('broken-url'))
})

test('a complete fixture sitemap is clean, with Arabic slugs percent-encoded', () => {
  assert.deepEqual(valid, ['/', '/videos', '/about', '/contact', '/contribute', '/category/a', '/category/أمثال-شعبية'])
  assert.equal(sitemapLoc('/category/أمثال-شعبية'), 'https://lesaneldad.com/category/%D8%A3%D9%85%D8%AB%D8%A7%D9%84-%D8%B4%D8%B9%D8%A8%D9%8A%D8%A9')
  assert.deepEqual(codesFor(urlset(entries(valid))), [])
})

test('XML syntax, declaration, encoding and namespace are enforced', () => {
  assert.ok(codesFor(urlset(entries(valid)).replace('</urlset>', '')).includes('xml-syntax'))
  assert.ok(codesFor(urlset(entries(valid)).replace('encoding="UTF-8"', 'encoding="ISO-8859-1"')).includes('xml-syntax'))
  assert.ok(codesFor(urlset(`${entries(valid)}\n  <url><loc>https://lesaneldad.com/?a=1&b=2</loc></url>`)).includes('xml-syntax'))
  assert.ok(codesFor(urlset(entries(valid)).replace('sitemaps.org/schemas/sitemap/0.9', 'example.com/ns')).includes('xml-namespace'))
  assert.ok(codesFor(new Uint8Array([...encoder.encode(urlset(entries(valid))), 0xff])).includes('encoding'))
  assert.ok(codesFor(new Uint8Array([0xef, 0xbb, 0xbf, ...encoder.encode(urlset(entries(valid)))])).includes('encoding'))
})

test('URLs must be canonical, escaped, absolute and on the production domain', () => {
  const extra = (loc: string) => codesFor(urlset(`${entries(valid)}\n  <url><loc>${loc}</loc></url>`))
  assert.ok(extra('https://lesaneldad.com/category/أمثال-شعبية').includes('loc-not-escaped'))
  assert.ok(extra('/category/a').includes('loc-invalid'))
  assert.ok(extra('http://lesaneldad.com/category/a').includes('loc-domain'))
  assert.ok(extra('https://www.lesaneldad.com/category/a').includes('loc-domain'))
  assert.ok(extra('https://lesaneldad.com/category/a/').includes('loc-not-canonical'))
  assert.ok(extra('https://lesaneldad.com/category/a?x=1').includes('loc-not-canonical'))
})

test('drafts, hidden sections, pending routes, broken pages, duplicates and search are rejected', () => {
  const extra = (path: string) => codesFor(urlset(`${entries(valid)}\n  <url><loc>${sitemapLoc(path)}</loc></url>`))
  assert.ok(extra('/category/hidden').includes('hidden-section'))
  assert.ok(extra('/video/v1').includes('pending-route'))
  assert.ok(extra('/article/missing').includes('broken-url'))
  assert.ok(extra('/category/a').includes('duplicate-url'))
  assert.ok(extra('/search').includes('unlisted-page'))
  assert.ok(codesFor(urlset(entries(valid.slice(1)))).includes('missing-url'))
})

test('lastmod and other non-standard children are rejected', () => {
  const dated = urlset(entries(valid)).replace('</loc></url>', '</loc><lastmod>2026-01-01</lastmod></url>')
  assert.ok(codesFor(dated).includes('lastmod'))
  const extraTag = urlset(entries(valid)).replace('</loc></url>', '</loc><priority>1.0</priority></url>')
  assert.ok(codesFor(extraTag).includes('xml-structure'))
})

test('robots.txt must point to the absolute production sitemap', () => {
  assert.ok(checkRobots('User-agent: *\nSitemap: /sitemap.xml\n').some((issue) => issue.code === 'robots-sitemap'))
  assert.deepEqual(checkRobots('User-agent: *\nAllow: /\n\nSitemap: https://lesaneldad.com/sitemap.xml\n'), [])
})
