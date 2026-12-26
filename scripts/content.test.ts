import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  contentSource,
  currentLinks,
  getCarouselSlides,
  getFeatured,
  getPublished,
  getCategoryItems,
  getMainNav,
  getReachable,
  getTopicItems,
  getVisibleCategories,
  getVisibleTopics,
  isReachable,
  searchContent,
} from '../src/content/selectors.ts'
import { articles } from '../src/data/articles.ts'
import { type ContentSource, isPublic, resolvePath, visibleTopics } from '../src/content/rules.ts'
import { summarize, validateContent } from '../src/content/validate.ts'
import { categories } from '../src/data/categories.ts'
import { videos } from '../src/data/videos.ts'
import type { Category, ContentItem, Topic, VideoContent } from '../src/types/content.ts'

const codes = (source: ContentSource) => validateContent(source).map((issue) => issue.code)
const errorCodes = (source: ContentSource) => summarize(validateContent(source)).errors.map((issue) => issue.code)

const cat = (id: string): Category => ({ id, slug: id, name: id, description: id, image: '/x.webp' })
const topic = (id: string, categoryId: string): Topic => ({ id, slug: id, categoryId, name: id })
const video = (id: string, extra: Partial<VideoContent> = {}): VideoContent => ({
  type: 'video',
  id,
  slug: id,
  title: `title ${id}`,
  summary: `summary ${id}`,
  categoryId: 'a',
  cover: { src: '/c.webp', alt: 'alt' },
  featured: false,
  status: 'published',
  source: `https://media.example/${id}.mp4`,
  duration: null,
  ...extra,
})
const source = (items: ContentItem[], topics: Topic[] = [], cats = [cat('a'), cat('b')]): ContentSource => ({
  categories: cats,
  topics,
  items,
})

test('real catalog validates with no errors', () => {
  const { errors } = summarize(validateContent(contentSource))
  assert.deepEqual(errors, [])
})

test('all 27 videos keep their R2 sources', () => {
  assert.equal(videos.length, 27)
  const sources = videos.map((item) => item.source)
  assert.ok(sources.every((url) => url?.startsWith('https://media.lesaneldad.com/') && url.endsWith('.mp4')))
  assert.equal(new Set(sources).size, 27)
})

test('مكتبة مصر العامة points to its corrected media file', () => {
  const item = videos.find((video) => video.id === 'vid-lisan-fdf125a7c3')
  assert.equal(
    item?.source,
    `https://media.lesaneldad.com/${encodeURIComponent('لسان الضاد')}/${encodeURIComponent('مكتبة مصر العامة-v2.mp4')}`,
  )
  assert.equal(item?.duration, '01:20')
})

test('the five approved titles are applied, the two duplicates stay drafts, the character videos are published', () => {
  const titleOf = (id: string) => videos.find((item) => item.id === id)
  assert.equal(titleOf('vid-proverbs-96ac372387')?.title, 'المثل وعكسه')
  assert.equal(titleOf('vid-phenomena-0793a80f81')?.title, 'الفرانكو وتأثيره على هويتنا اللغوية')
  assert.equal(titleOf('vid-qul-c7750d4620')?.title, 'الفصحى على الشاشة: حوار مع المذيع والدكتور خالد عاشور حول واقع اللغة العربية في الإعلام')
  assert.equal(titleOf('vid-lisan-39f8837a89')?.title, 'بُعد الأجيال عن لغتهم الأم')
  assert.equal(titleOf('vid-misc-4b5f89ace6')?.title, 'حكاية ميار الشوربجي')
  for (const id of ['vid-lisan-e2779fbd7b', 'vid-phenomena-765a35cb32']) {
    assert.equal(titleOf(id)?.status, 'draft', id)
  }
  const characters: Record<string, [string, string]> = {
    'vid-figures-39d59dd4e5': ['سيبويه', 'شخصيات/سيبوية.mp4'],
    'vid-figures-0a4a1331a3': ['سيد حجاب', 'شخصيات/سيد جحاب.mp4'],
    'vid-figures-07e6cd9e95': ['عمرو بن كلثوم', 'شخصيات/عمرو ابن كلثوم.mp4'],
  }
  for (const [id, [title, file]] of Object.entries(characters)) {
    const item = titleOf(id)
    assert.equal(item?.status, 'published', id)
    assert.equal(item?.slug, id)
    assert.equal(item?.title, title)
    assert.equal(item?.categoryId, 'figures')
    assert.equal(item?.source, `https://media.lesaneldad.com/${file.split('/').map(encodeURIComponent).join('/')}`)
  }
  assert.equal(getPublished('article').length, 42)
  assert.equal(getPublished('infographic').length, 9)
})

test('approved drafts are hidden; 25 videos and 42 articles are public', () => {
  const hidden = ['vid-phenomena-765a35cb32', 'vid-lisan-e2779fbd7b']
  const publicIds = getPublished('video').map((item) => item.id)
  assert.equal(publicIds.length, 25)
  assert.equal(videos.filter((item) => item.status === 'draft').length, 2)
  assert.ok(publicIds.includes('vid-phenomena-684e94a26c'))
  assert.ok(publicIds.includes('vid-misc-2444468c26'))
  assert.ok(publicIds.includes('vid-lisan-fdf125a7c3'))
  for (const id of hidden) assert.ok(!publicIds.includes(id), id)
  assert.ok(publicIds.includes('vid-misc-f4dedb01df'))
  assert.ok(publicIds.includes('vid-qul-1b4ee32ad2'))
  assert.equal(getPublished('article').length, 42)
  assert.equal(getPublished('infographic').length, 9)
  assert.ok(getFeatured().every((item) => item.status === 'published'))
})

test('شخصيات stays visible with its published articles; other categories follow their content', () => {
  const visible = getVisibleCategories().map((category) => category.id)
  assert.deepEqual(visible, categories.map((category) => category.id))
  assert.equal(resolvePath('/category/شخصيات', contentSource).ok, true)
  assert.equal(getCategoryItems('figures', 'article').length, 6)
  assert.equal(getCategoryItems('figures', 'video').length, 3)
  assert.equal(
    categories.find((category) => category.id === 'figures')?.emptyMessage,
    'قريبًا… نلتقي مع شخصيات صنعت أثرًا في اللغة والثقافة العربية.',
  )
  assert.equal(resolvePath('/category/حكم-وأمثال', contentSource).ok, true)
  assert.equal(resolvePath('/category/أمثلة', contentSource).ok, false)
})

test('category and subheading URLs use Arabic slugs; IDs are unchanged', () => {
  const slugs = Object.fromEntries(categories.map((category) => [category.id, category.slug]))
  assert.deepEqual(slugs, {
    lisan: 'لسان-الضاد',
    qul: 'قل-ولا-تقل',
    dialects: 'اللهجات',
    figures: 'شخصيات',
    phenomena: 'ظواهر-غريبة',
    proverbs: 'حكم-وأمثال',
    misc: 'منوعات',
  })
  assert.deepEqual(
    contentSource.topics.map((entry) => [entry.id, entry.slug]),
    [
      ['proverbs-popular', 'أمثال-شعبية'],
      ['proverbs-corrections', 'تصحيح-الأمثال'],
      ['qul-street-polls', 'استطلاعات-الشارع'],
      ['misc-places-heritage', 'أماكن-وتراث'],
    ],
  )
  assert.equal(resolvePath(encodeURI('/category/حكم-وأمثال/أمثال-شعبية'), contentSource).ok, true)
  assert.equal(resolvePath(encodeURI('/category/أمثلة/أمثال-شعبية'), contentSource).ok, false)
  assert.equal(resolvePath('/category/%D9%84%D8%B3%D8%A7%D9%86-%D8%A7%D9%84%D8%B6%D8%A7%D8%AF', contentSource).ok, true)
  for (const old of ['lisan-al-dad', 'qul-wa-la-taqul', 'dialects', 'phenomena', 'proverbs', 'misc', 'proverbs/popular-proverbs']) {
    assert.equal(resolvePath(`/category/${old}`, contentSource).ok, false, old)
  }
  for (const link of currentLinks) assert.ok(!/\/category\/[a-z]/.test(link.path), link.path)
})

test('section slugs with diacritics, tatweel, spaces or stray hyphens are invalid', () => {
  for (const slug of ['أمثَلة', 'أمثـلة', 'أمثال شعبية', '-أمثلة', 'أمثلة--شعبية', 'Proverbs']) {
    assert.ok(errorCodes(source([video('v1')], [], [{ ...cat('a'), slug }, cat('b')])).includes('invalid-slug'), slug)
  }
  assert.deepEqual(errorCodes(source([video('v1')], [], [{ ...cat('a'), slug: 'أمثال-شعبية' }, cat('b')])), [])
})

test('homepage data: featured videos only, no drafts, no unreachable items', () => {
  const featured = getFeatured().filter(isReachable)
  assert.deepEqual(
    featured.map((item) => item.id),
    ['vid-proverbs-96ac372387', 'vid-qul-c7750d4620', 'vid-lisan-23b0820390', 'vid-dialects-78a8d78502'],
  )
  assert.ok(featured.every((item) => item.type === 'video' && item.status === 'published'))
  const latest = getReachable().filter((item) => !item.featured)
  assert.equal(latest.length, 63)
  assert.ok(latest.every((item) => item.status === 'published'))
  assert.equal(getReachable('article').length, 42)
  assert.deepEqual(getReachable('infographic'), [])
})

test('carousel slides keep published picks in order and replace unusable ones by type', () => {
  const slides = getCarouselSlides([
    { type: 'article', id: 'article-lisan-17d56835d7' },
    { type: 'video', id: 'vid-lisan-e2779fbd7b' },
    { type: 'infographic', id: 'infographic-qul-755422964c' },
    { type: 'video', id: 'vid-figures-39d59dd4e5' },
    { type: 'article', id: 'missing-article' },
  ], new Set(['infographic-qul-755422964c']))
  assert.deepEqual(slides.map((item) => item.type), ['article', 'video', 'infographic', 'video', 'article'])
  assert.equal(slides[0].id, 'article-lisan-17d56835d7')
  assert.notEqual(slides[1].id, 'vid-lisan-e2779fbd7b')
  assert.notEqual(slides[1].categoryId, slides[0].categoryId)
  assert.notEqual(slides[2].id, 'infographic-qul-755422964c')
  assert.equal(slides[3].id, 'vid-figures-39d59dd4e5')
  assert.equal(new Set(slides.map((item) => item.id)).size, slides.length)
  for (let index = 1; index < slides.length; index += 1) {
    assert.notEqual(slides[index].categoryId, slides[index - 1].categoryId, `slide ${index}`)
  }
  assert.ok(slides.every((item) => item.status === 'published' && item.cover.src))
  assert.ok(slides.filter((item) => item.type !== 'infographic').every(isReachable))
})

test('each category lists exactly its published videos, once', () => {
  const expected: Record<string, number> = { lisan: 4, qul: 5, dialects: 2, figures: 3, phenomena: 2, proverbs: 4, misc: 5 }
  let total = 0
  for (const category of getVisibleCategories()) {
    const ids = getCategoryItems(category.id, 'video').filter(isReachable).map((item) => item.id)
    assert.equal(ids.length, expected[category.id], category.id)
    assert.equal(new Set(ids).size, ids.length, `${category.id} has duplicates`)
    total += ids.length
  }
  assert.equal(total, 25)
  for (const video of getPublished('video')) {
    assert.equal(resolvePath(`/category/${categories.find((c) => c.id === video.categoryId)?.slug}`, contentSource).ok, true)
  }
})

test('navigation includes شخصيات', () => {
  const nav = getMainNav()
  assert.equal(nav[0].to, '/')
  assert.deepEqual(
    nav.slice(1).map((item) => item.to),
    getVisibleCategories().map((category) => `/category/${category.slug}`),
  )
  assert.ok(nav.some((item) => item.to === '/category/شخصيات' && item.label === 'شخصيات'))
})

test('search covers only reachable published content', () => {
  const all = searchContent('')
  assert.equal(all.length, 67)
  assert.ok(all.every((item) => item.status === 'published' && isReachable(item)))
  for (const article of articles) {
    const results = searchContent(article.title)
    if (article.status === 'published') assert.ok(results.some((item) => item.id === article.id), article.slug)
    else assert.ok(!results.some((item) => item.id === article.id), article.slug)
  }
  assert.deepEqual(searchContent('مكتبة مصر العامة').map((item) => item.id), ['vid-lisan-fdf125a7c3'])
  assert.deepEqual(
    searchContent('فن الخط').map((item) => item.id),
    ['vid-misc-f4dedb01df'],
  )
  assert.ok(searchContent('اللهجات').length >= 2)
})

test('the four approved subheadings hold exactly their assigned published videos', () => {
  const assigned: Record<string, [string, string, string[]]> = {
    'proverbs-popular': ['proverbs', 'أمثال شعبية', ['vid-proverbs-76eb4bedd1', 'vid-proverbs-c734bdbba3']],
    'proverbs-corrections': ['proverbs', 'تصحيح الأمثال', ['vid-proverbs-96ac372387', 'vid-proverbs-462c60e2e1']],
    'qul-street-polls': ['qul', 'استطلاعات الشارع', ['vid-qul-39c7b613d8', 'vid-qul-95597f9c09']],
    'misc-places-heritage': ['misc', 'أماكن وتراث', ['vid-misc-15f6a8a175', 'vid-misc-78668866cf']],
  }
  assert.deepEqual(contentSource.topics.map((entry) => entry.id), Object.keys(assigned))
  for (const entry of contentSource.topics) {
    const [categoryId, name, ids] = assigned[entry.id]
    assert.equal(entry.categoryId, categoryId, entry.id)
    assert.equal(entry.name, name, entry.id)
    assert.deepEqual(getTopicItems(entry.id).map((item) => item.id).sort(), [...ids].sort(), entry.id)
    const category = categories.find((c) => c.id === categoryId)!
    assert.equal(resolvePath(`/category/${category.slug}/${entry.slug}`, contentSource).ok, true, entry.id)
  }
  const withTopic = contentSource.items.filter((item) => item.topicId).map((item) => item.id)
  assert.deepEqual(withTopic.sort(), Object.values(assigned).flatMap(([, , ids]) => ids).sort())
  assert.deepEqual(getVisibleTopics('lisan'), [])
  assert.deepEqual(getVisibleTopics('dialects'), [])
  assert.deepEqual(getVisibleTopics('phenomena'), [])
})

test('topic routes resolve only for visible topics in the right category', () => {
  const src = source([video('v1', { topicId: 't1' })], [topic('t1', 'a'), topic('t2', 'a')])
  assert.equal(resolvePath('/category/a/t1', src).ok, true)
  assert.deepEqual(resolvePath('/category/a/t2', src), { ok: false, reason: 'empty' })
  assert.deepEqual(resolvePath('/category/b/t1', src), { ok: false, reason: 'not-found' })
})

test('content items carry no date fields', () => {
  for (const item of contentSource.items) {
    assert.ok(!Object.keys(item).some((key) => /date|At$/i.test(key)), item.id)
  }
})

test('invalid category reference is an error and hides the item', () => {
  const src = source([video('v1', { categoryId: 'nope' })])
  assert.ok(errorCodes(src).includes('item-invalid-category'))
  assert.equal(isPublic(src.items[0], src), false)
})

test('invalid parent heading reference is an error', () => {
  assert.ok(errorCodes(source([video('v1')], [topic('t1', 'nope')])).includes('topic-invalid-category'))
  assert.ok(errorCodes(source([video('v1', { topicId: 'missing' })])).includes('item-invalid-topic'))
  assert.ok(
    errorCodes(source([video('v1', { topicId: 't1' })], [topic('t1', 'b')])).includes('item-topic-category-mismatch'),
  )
})

test('duplicate ids and slugs are errors', () => {
  assert.ok(errorCodes(source([video('v1'), video('v1', { slug: 'other' })])).includes('duplicate-item-id'))
  assert.ok(errorCodes(source([video('v1'), video('v2', { slug: 'v1' })])).includes('duplicate-item-slug'))
  assert.ok(errorCodes(source([video('v1')], [], [cat('a'), cat('a')])).includes('duplicate-category-id'))
  assert.ok(errorCodes(source([video('v1')], [topic('t', 'a'), topic('t', 'a')])).includes('duplicate-topic-id'))
})

test('published content with missing fields is an error and not public; drafts are allowed', () => {
  const broken = source([video('v1', { title: '  ' }), video('v2', { source: '' })])
  assert.equal(errorCodes(broken).filter((code) => code === 'published-missing-fields').length, 2)
  assert.ok(broken.items.every((item) => !isPublic(item, broken)))
  assert.deepEqual(errorCodes(source([video('v1', { title: '', status: 'draft' })])), [])
})

test('headings with no published content are hidden and reported', () => {
  const src = source([video('v1', { topicId: 't1', status: 'draft' }), video('v2')], [topic('t1', 'a')])
  assert.deepEqual(visibleTopics(src, 'a'), [])
  const all = codes(src)
  assert.ok(all.includes('topic-empty'))
  assert.ok(all.includes('category-empty'))
})

test('routes to missing, draft, or hidden content do not resolve', () => {
  const src = source([video('v1'), video('v2', { status: 'draft' })])
  assert.equal(resolvePath('/category/a', src).ok, true)
  assert.deepEqual(resolvePath('/category/b', src), { ok: false, reason: 'empty' })
  assert.deepEqual(resolvePath('/category/zzz', src), { ok: false, reason: 'not-found' })
  assert.deepEqual(resolvePath('/article/missing', src), { ok: false, reason: 'not-found' })
  assert.deepEqual(resolvePath('/nowhere/at/all', src), { ok: false, reason: 'unknown-route' })
  assert.deepEqual(resolvePath('/video/v1', src), { ok: false, reason: 'route-not-live' })
  const broken = validateContent(src, [{ label: 'x', path: '/category/b' }])
  assert.ok(broken.some((issue) => issue.code === 'broken-link' && issue.level === 'error'))
})

test('two published items sharing one media file is an error', () => {
  const shared = 'https://media.example/same.mp4'
  assert.ok(
    errorCodes(source([video('v1', { source: shared }), video('v2', { source: shared })])).includes('duplicate-public-media'),
  )
  assert.ok(
    !errorCodes(source([video('v1', { source: shared }), video('v2', { source: shared, status: 'draft' })])).includes(
      'duplicate-public-media',
    ),
  )
})
