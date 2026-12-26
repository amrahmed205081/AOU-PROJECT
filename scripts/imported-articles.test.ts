import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import sharp from 'sharp'
import { articleToContent } from '../src/content/catalog.ts'
import { resolvePath } from '../src/content/rules.ts'
import { contentSource, getCategoryGallery, getCategoryItems, getPublishedBySlug, getReachable, searchContent } from '../src/content/selectors.ts'
import { articles } from '../src/data/articles.ts'
import { importedArticles } from '../src/data/importedArticles.ts'
import { infographics } from '../src/data/infographics.ts'
import { videos } from '../src/data/videos.ts'
import type { ArticleBlock } from '../src/types/content.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url))
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')

interface Fixture {
  previewArticlesHash: string
  videosHash: string
  articles: {
    id: string
    sourceDocument: string
    title: string
    categoryId: string
    author: string | null
    textHash: string
    embeddedImages: number
  }[]
}
interface Asset {
  label: string
  source: string
  sourceSha256: string
  articleSlug?: string
  categoryGallery?: string
  afterBlock?: number
  src: string
  thumbnail: string
  width: number
  height: number
  alt: string
}

const fixture = JSON.parse(read('scripts/imported-articles.fixture.json').toString('utf8')) as Fixture
const assets = JSON.parse(read('src/data/articleImageSources.json').toString('utf8')) as Asset[]

function textOf(blocks: ArticleBlock[]) {
  return blocks.flatMap((block): [number, string][] => {
    if (block.type === 'image') return []
    if (block.type === 'list') return block.items.map((item) => [item.source, item.text])
    if (block.type === 'poetry') return block.lines.map((line) => [line.source, line.text])
    return [[block.source, block.text]]
  })
}
const imagesOf = (blocks: ArticleBlock[] = []) => blocks.flatMap((block) => block.type === 'image' ? [block.image] : [])

test('42 imported articles are published in their seven source categories', () => {
  assert.equal(importedArticles.length, 42)
  assert.equal(new Set(importedArticles.map((a) => a.sourceDocument)).size, 42)
  const mapping: Record<string, string> = {
    'حكم وامثال': 'proverbs',
    'شخصيات': 'figures',
    'ظواهر لغويه': 'phenomena',
    'قل ولا تقل': 'qul',
    'لسان الضاد': 'lisan',
    'لهجات': 'dialects',
    'منوعات': 'misc',
  }
  const counts: Record<string, number> = {}
  for (const article of importedArticles) {
    assert.equal(article.status, 'published')
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(article.categoryId, mapping[article.sourceDocument!.split('/')[0]])
    counts[article.categoryId] = (counts[article.categoryId] ?? 0) + 1
    assert.equal(getPublishedBySlug('article', article.slug)?.id, article.id)
    assert.equal(resolvePath(`/article/${article.slug}`, contentSource).ok, true)
    assert.ok(getCategoryItems(article.categoryId, 'article').some((item) => item.id === article.id))
    assert.ok(getReachable('article').some((item) => item.id === article.id))
    assert.ok(searchContent(article.title).some((item) => item.id === article.id))
  }
  assert.deepEqual(counts, { proverbs: 6, figures: 6, phenomena: 6, qul: 6, lisan: 6, dialects: 6, misc: 6 })
  assert.equal(new Set(articles.map((a) => a.id)).size, articles.length)
  assert.equal(new Set(articles.map((a) => a.slug)).size, articles.length)
  assert.equal(new Set(importedArticles.map((a) => a.title)).size, 42)
  assert.equal(new Set(importedArticles.map((a) => a.excerpt)).size, 42)
})

test('imported article text, titles, and attribution match the source manifest', () => {
  importedArticles.forEach((article, index) => {
    const expected = fixture.articles[index]
    assert.equal(article.sourceDocument, expected.sourceDocument, expected.id)
    assert.equal(article.title, expected.title, expected.id)
    assert.equal(article.categoryId, expected.categoryId, expected.id)
    assert.equal(hash(textOf(article.blocks ?? [])), expected.textHash, expected.id)
    assert.deepEqual(article.content, textOf(article.blocks ?? []).map((entry) => entry[1]))
    assert.equal(article.publishedAt, undefined)
    if (expected.author) {
      assert.equal(article.author, expected.author, expected.id)
      assert.equal(article.attribution, undefined)
    } else {
      assert.equal(article.author, undefined)
      assert.equal(article.attribution, 'كتابة: سماء عبد الحكيم')
    }
    const content = articleToContent(article)
    assert.equal(content.author, article.author)
    assert.equal(content.attribution, article.attribution)
  })
  assert.equal(importedArticles.filter((a) => !a.author).length, 6)
})

test('local source manifest agrees with imported content when available', (t) => {
  const path = new URL('../reports/articles-preparation-manifest.json', import.meta.url)
  if (!existsSync(path)) {
    t.skip('The local inspection manifest is gitignored.')
    return
  }
  const manifest = JSON.parse(readFileSync(path, 'utf8')) as {
    articles: {
      title: string
      titleSourceBlocks: number[]
      blocks: { index: number; text: string }[]
      embeddedImages: { proposedAfterBlock: number | null; block: number }[]
    }[]
  }
  manifest.articles.forEach((source, index) => {
    const article = importedArticles[index]
    assert.deepEqual(
      textOf(article.blocks ?? []),
      source.blocks
        .filter((block) => block.text.trim() && !source.titleSourceBlocks.includes(block.index))
        .map((block) => [block.index, block.text]),
      article.slug,
    )
  })
})

test('all 26 embedded and 13 standalone images are accounted for', async () => {
  assert.equal(assets.length, 39)
  assert.equal(assets.filter((a) => a.label.startsWith('A')).length, 26)
  assert.equal(assets.filter((a) => a.label.startsWith('S')).length, 13)
  assert.equal(new Set(assets.map((a) => a.src)).size, 39)
  const files = new Set<string>()
  for (const asset of assets) {
    assert.ok(asset.source && asset.sourceSha256)
    assert.match(asset.alt, /[\u0600-\u06ff]/)
    for (const path of [asset.src, asset.thumbnail]) {
      assert.ok(path.startsWith('/images/articles/'))
      const bytes = read(`public${path}`)
      const meta = await sharp(bytes).metadata()
      assert.ok(meta.width && meta.height, path)
      if (path === asset.src) {
        assert.equal(meta.width, asset.width, path)
        assert.equal(meta.height, asset.height, path)
      }
      files.add(path.split('/').pop()!)
    }
    if (asset.articleSlug) {
      const article = importedArticles.find((a) => a.slug === asset.articleSlug)!
      assert.ok(article, asset.label)
      const blocks = article.blocks ?? []
      const index = blocks.findIndex((b) => b.type === 'image' && b.image.src === asset.src)
      assert.ok(index >= 0, asset.label)
    } else {
      assert.ok(getCategoryGallery(asset.categoryGallery!).some((item) => item.image.src === asset.src), asset.label)
    }
  }
  assert.deepEqual(readdirSync(new URL('../public/images/articles/', import.meta.url)).sort(), [...files].sort())

  importedArticles.forEach((article, index) => {
    const embedded = assets.filter((a) => a.label.startsWith('A') && a.articleSlug === article.slug).map((a) => a.src)
    assert.equal(embedded.length, fixture.articles[index].embeddedImages)
    const rendered = imagesOf(article.blocks).map((image) => image.src)
    assert.deepEqual(rendered.filter((src) => embedded.includes(src)), embedded)
    const expected = assets.filter((a) => a.articleSlug === article.slug).map((a) => a.src).sort()
    assert.deepEqual([...rendered].sort(), expected)
  })
})

test('A37 images follow their introductory sentences and A40 remains complete', () => {
  const memes = importedArticles[36]
  const blocks = memes.blocks!
  const phrases = ['إنني أتألم بصمت', 'لقد نفد صبري', 'لقد خذلني من ظننت به خيرًا']
  const positions = blocks.flatMap((block, index) => block.type === 'image' ? [index] : [])
  assert.equal(positions.length, 3)
  positions.forEach((position, index) => {
    const previous = blocks[position - 1]
    const image = blocks[position]
    assert.ok(previous.type === 'paragraph' && previous.text.includes(phrases[index]))
    assert.ok(image.type === 'image' && image.image.alt.includes(phrases[index]))
  })

  const a40 = importedArticles[39]
  assert.equal(a40.status, 'published')
  assert.ok(a40.content.some((text) => text.startsWith('هل تودين كتابة مقالات بنفس هذا الأسلوب')))
  assert.ok(a40.content.includes(': حين تتكلم الحروف'))
  assert.equal(imagesOf(a40.blocks).length, 1)
  assert.equal(imagesOf(a40.blocks)[0].alt, 'إنفوجرافيك عن مبادئ وأسس العدالة في المجتمع')
})

test('category galleries contain unmatched and uncertain standalone infographics', () => {
  const labels = (category: string) => getCategoryGallery(category).map(
    (item) => assets.find((asset) => asset.src === item.image.src)?.label,
  )
  assert.deepEqual(labels('figures'), ['S01', 'S02'])
  assert.deepEqual(labels('qul'), ['S03', 'S05'])
  assert.deepEqual(labels('lisan'), ['S06', 'S09', 'S10', 'S12', 'S13'])
  for (const category of ['proverbs', 'phenomena', 'dialects', 'misc']) assert.deepEqual(labels(category), [])
  assert.equal(infographics.length, 9)

  const assigned = Object.fromEntries(
    assets.filter((a) => a.label.startsWith('S') && a.articleSlug).map((a) => [a.label, a.articleSlug]),
  )
  assert.deepEqual(assigned, {
    S04: 'words-used-with-wrong-meanings',
    S07: 'pre-islamic-poetry',
    S08: 'when-letters-speak',
    S11: 'when-letters-speak',
  })
  const used = new Set(importedArticles.flatMap((a) => imagesOf(a.blocks).map((image) => image.src)))
  for (const item of infographics) {
    assert.ok(!used.has(item.image.src))
    assert.equal(item.summary, '')
    const asset = assets.find((a) => a.src === item.image.src)!
    assert.equal(asset.categoryGallery, item.categoryId)
  }
})

test('articles without images are public and existing previews and videos are unchanged', () => {
  const withoutImages = importedArticles.filter((a) => imagesOf(a.blocks).length === 0)
  assert.equal(withoutImages.length, 16)
  for (const article of withoutImages) {
    assert.equal(article.featuredImage, undefined)
    assert.ok(getPublishedBySlug('article', article.slug))
  }
  const previews = articles.filter((a) => !a.blocks)
  assert.equal(previews.length, 28)
  assert.ok(previews.every((a) => a.status === 'draft'))
  assert.equal(hash(previews), fixture.previewArticlesHash)
  assert.equal(videos.length, 27)
  assert.equal(hash(videos), fixture.videosHash)
})
