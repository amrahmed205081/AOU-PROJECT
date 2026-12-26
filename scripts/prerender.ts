import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { categoryPath, itemPath, parsePath, topicPath } from '../src/content/routes.ts'
import { contentSource, getPublished, getReachable, getVisibleCategories, getVisibleTopics } from '../src/content/selectors.ts'
import { categories, getCategoryById } from '../src/data/categories.ts'
import { siteSettings } from '../src/data/siteSettings.ts'
import { publishedVideos } from '../src/data/videos.ts'
import { homeLink, utilityLinks } from '../src/data/navigation.ts'
import { formatToday } from '../src/utils/format.ts'
import { categoryContent, seoForPath } from '../src/seo/routeSeo.ts'
import {
  articleImage,
  articleSourceImage,
  categoryImage,
  homeSeo,
  notFoundSeo,
  renderHead,
  type PageSeo,
} from '../src/seo/seo.ts'
import type { ArticleContent } from '../src/types/content.ts'
import { renderSitemap } from './generate-sitemap.ts'
import { expectedSitemapPaths } from './sitemap.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const href = (path: string) => esc(encodeURI(path))
const link = (path: string, label: string) => `<a href="${href(path)}">${esc(label)}</a>`
const list = (items: string[]) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : '')
const lines = (text: string) => esc(text).replace(/\n/g, '<br>')

function articleBody(article: ArticleContent) {
  const category = getCategoryById(article.categoryId)!
  const crumbs = `<nav class="crumb" aria-label="مسار التنقل"><ol><li>${link('/', 'الرئيسية')}</li><li>${link(categoryPath(category), category.name)}</li><li>${esc(article.title)}</li></ol></nav>`
  const author = article.author ? `كتابة: ${article.author}` : article.attribution
  let body = ''
  if (article.blocks) {
    body = article.blocks
      .map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return `<p>${lines(block.text)}</p>`
          case 'heading': {
            const tag = block.level === 3 ? 'h3' : 'h2'
            return `<${tag}>${block.wordMarker ? `${esc(block.wordMarker)} ` : ''}${lines(block.text)}</${tag}>`
          }
          case 'quote':
            return `<blockquote><p>${lines(block.text)}</p></blockquote>`
          case 'poetry':
            return `<p class="article-poetry">${block.lines.map((line) => esc(line.text)).join('<br>')}</p>`
          case 'list': {
            const tag = block.ordered ? 'ol' : 'ul'
            return `<${tag} class="article-list">${block.items
              .map((item) => `<li>${item.wordMarker ? `${esc(item.wordMarker)} ` : ''}${lines(item.text)}</li>`)
              .join('')}</${tag}>`
          }
          case 'image':
            return `<figure class="article-inline-image"><img src="${esc(block.image.src)}" alt="${esc(block.image.alt)}" width="${block.image.width}" height="${block.image.height}" loading="${index <= 2 && !article.blocks!.slice(0, index).some((entry) => entry.type === 'image') ? 'eager' : 'lazy'}" style="display:block;width:100%;height:auto"></figure>`
        }
      })
      .join('\n')
  } else {
    body = article.body.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('\n')
  }
  const related = (getReachable('article') as ArticleContent[]).filter(
    (item) => item.categoryId === article.categoryId && item.id !== article.id,
  )
  return `<div class="container page"><article class="article">${crumbs}<h1 class="article__title">${esc(article.title)}</h1>${
    author ? `<div class="article__meta">${esc(author)}</div>` : ''
  }<div class="prose prose--structured">${body}</div><section class="related"><h2>مقالات ذات صلة</h2>${list(
    related.map((item) => link(itemPath(item), item.title)),
  )}<p>${link(categoryPath(category), `جميع مقالات قسم ${category.name}`)}</p></section></article></div>`
}

/** Initial semantic HTML for crawlers; React replaces it with the interactive page. */
function staticBody(path: string, seo: PageSeo) {
  const parsed = parsePath(path)
  let content = ''
  if (path === '/') {
    const articles = getReachable('article')
    content = `<div class="page-home"><div class="container home-intro"><h1>${esc(siteSettings.brandName)} <span>بوابتك إلى اللغة العربية وهويتها وثقافتها</span></h1><p>يجمع موقع ${esc(siteSettings.brandName)} مقالات ومقاطع مصوّرة وإنفوجرافيك عن اللغة العربية وتراثها وثقافتها.</p></div>
<div class="container">${getVisibleCategories()
      .map((category) => {
        const items = articles.filter((item) => item.categoryId === category.id)
        return `<section><h2>${link(categoryPath(category), category.name)}</h2><p>${esc(category.description)}</p>${list(
          items.map((item) => link(itemPath(item), item.title)),
        )}</section>`
      })
      .join('')}</div></div>`
  } else if (parsed?.kind === 'article') {
    const article = getPublished('article').find((item) => item.slug === parsed.slug) as ArticleContent | undefined
    if (article) content = articleBody(article)
  } else if (parsed?.kind === 'category' || parsed?.kind === 'topic') {
    const data = categoryContent(path)
    if (data) {
      const { category, topic, items, gallery } = data
      const articles = items.filter((item) => item.type === 'article')
      const videos = items.filter((item) => item.type === 'video')
      content = `<div class="container page"><nav class="crumb" aria-label="مسار التنقل"><ol><li>${link('/', 'الرئيسية')}</li><li>${
        topic ? link(categoryPath(category), category.name) : esc(category.name)
      }</li>${topic ? `<li>${esc(topic.name)}</li>` : ''}</ol></nav><h1>${esc(topic?.name ?? category.name)}</h1><p>${esc(
        topic?.description ?? category.description,
      )}</p>${
        getVisibleTopics(category.id).length
          ? `<nav class="video-filters" aria-label="موضوعات القسم">${getVisibleTopics(category.id)
              .map((item) => `<a class="video-filters__chip" href="${href(topicPath(category, item))}">${esc(item.name)}</a>`)
              .join('')}</nav>`
          : ''
      }${articles.length ? `<h2>مقالات</h2>${list(articles.map((item) => `${link(itemPath(item), item.title)} — ${esc(item.summary)}`))}` : ''}${
        videos.length ? `<h2>فيديوهات</h2>${list(videos.map((item) => `${esc(item.title)} — ${esc(item.summary)}`))}` : ''
      }${
        gallery.length
          ? `<h2>معرض الإنفوجرافيك</h2>${gallery
              .map(
                (item) =>
                  `<figure><img src="${esc(item.cover.thumbnail ?? item.image.src)}" alt="${esc(item.cover.alt)}" width="${item.image.width}" height="${item.image.height}" loading="lazy" style="max-width:100%;height:auto"><figcaption>${esc(item.title)}</figcaption></figure>`,
              )
              .join('')}`
          : ''
      }</div>`
    }
  } else if (path === '/videos') {
    content = `<div class="container page"><h1>معرض الفيديو</h1><p>${esc(seo.description)}</p>${list(
      publishedVideos.map((video) => `${esc(video.title)} — ${esc(video.excerpt)}`),
    )}</div>`
  } else if (path === '/about') {
    content = `<div class="container page"><h1>من نحن</h1><div class="prose-page prose"><p>لسان الضاد منصة ثقافية رقمية تهدف إلى الاحتفاء باللغة العربية، وإبراز جمالها وتنوعها وثرائها، من خلال محتوى مرئي ومعرفي متنوع.</p><p>تجمع المنصة موضوعات عن اللغة العربية واللهجات والأمثال والتراث والظواهر اللغوية، وتسعى إلى تقديم المعرفة بأسلوب معاصر يجمع بين الأصالة وسهولة الوصول.</p></div></div>`
  } else {
    content = `<div class="container page"><h1>${esc(seo.title.replace(` | ${siteSettings.brandName}`, ''))}</h1><p>${esc(seo.description)}</p></div>`
  }
  const navItems = [homeLink, ...getVisibleCategories().map((c) => ({ label: c.name, to: categoryPath(c) }))]
  const nav = `<nav class="nav" aria-label="الأقسام"><div class="container nav__bar"><ul class="nav__list">${navItems
    .map((item) => {
      const isHome = item.to === '/'
      const active = isHome ? path === '/' : path === item.to || path.startsWith(`${item.to}/`)
      return `<li><a class="nav__link${isHome ? ' nav__link--home' : ''}${active ? ' is-active' : ''}" href="${href(item.to)}">${esc(item.label)}</a></li>`
    })
    .join('')}</ul><button class="nav__burger" type="button" aria-expanded="false" aria-controls="mobile-menu">القائمة</button></div><div class="nav__panel" id="mobile-menu"></div></nav>`
  const topbar = `<div class="topbar"><div class="container topbar__inner"><div class="topbar__start"><time>${esc(formatToday())}</time><nav class="topbar__links" aria-label="روابط مساعدة">${utilityLinks
    .map((item) => link(item.to, item.label))
    .join('')}</nav></div><div class="topbar__end"><form class="search search--desktop" role="search" action="/search"><label class="visually-hidden" for="site-search">بحث في الموقع</label><input id="site-search" name="q" placeholder="ابحث في الموقع..."></form><a class="icon-button" href="/search" aria-label="فتح البحث"></a><div class="social">${Object.keys(siteSettings.social)
    .map(() => '<span class="social__pending" aria-hidden="true"></span>')
    .join('')}</div></div></div></div>`
  const footer = `<footer class="footer"><div class="container"><nav aria-label="روابط إضافية">${[link('/videos', 'معرض الفيديو'), link('/about', 'من نحن')].join(' · ')}</nav></div></footer>`
  return `<div data-prerendered>${topbar}<header class="brand"><a class="brand__home" href="/" aria-label="${esc(`${siteSettings.brandName} – ${siteSettings.slogan}`)}"><img class="brand__banner" src="/images/brand/banner-panorama.jpg" alt="${esc(siteSettings.logoAlt)}" width="1280" height="260" fetchpriority="high"></a></header>${nav}<main id="content">${content}</main>${footer}</div>`
}

async function framed(source: string, target: string) {
  const input = join(root, 'public', source)
  if (!existsSync(input)) throw new Error(`Missing social image source: ${source}`)
  const image = await sharp(input)
    .resize(1200, 630, { fit: 'contain', background: '#efe3cf' })
    .flatten({ background: '#efe3cf' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer()
  writeFileSync(join(dist, target), image)
}

async function socialImages() {
  mkdirSync(join(dist, 'images/og'), { recursive: true })
  // The branded homepage preview is stored in public so builds do not depend on system fonts.
  if (!existsSync(join(dist, homeSeo().image.src))) throw new Error('Missing homepage social image')

  for (const category of categories) {
    await framed(category.background ?? category.image, categoryImage(category).src)
  }
  let count = 0
  for (const article of getPublished('article') as ArticleContent[]) {
    const source = articleSourceImage(article)
    const category = getCategoryById(article.categoryId)
    if (!source || !category) continue
    await framed(source.src, articleImage(article, category).src)
    count += 1
  }
  console.log(`Social images: homepage, ${categories.length} categories, ${count} articles`)
}

interface ManifestEntry {
  file: string
  imports?: string[]
  css?: string[]
}

const pageModules: Record<string, string> = {
  home: 'HomePage',
  category: 'CategoryPage',
  topic: 'CategoryPage',
  article: 'ArticlePage',
  videos: 'VideosPage',
  about: 'AboutPage',
  contact: 'ContactPage',
  contribute: 'ContributePage',
  search: 'SearchPage',
}

const manifestPath = join(dist, '.vite', 'manifest.json')

/** Start loading the current route's code and styles alongside the main bundle. */
function routePreloads(path: string, template: string): string {
  if (!existsSync(manifestPath)) return ''
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, ManifestEntry>
  const kind = parsePath(path)?.kind
  const name = (kind && pageModules[kind]) || 'NotFoundPage'
  const seen = new Set<string>()
  const tags: string[] = []
  const visit = (key: string) => {
    if (seen.has(key)) return
    seen.add(key)
    const entry = manifest[key]
    if (!entry) return
    for (const dependency of entry.imports ?? []) visit(dependency)
    if (!template.includes(`/${entry.file}"`)) {
      tags.push(`<link rel="modulepreload" crossorigin href="/${esc(entry.file)}" />`)
    }
    for (const css of entry.css ?? []) {
      if (!template.includes(`/${css}"`)) tags.push(`<link rel="stylesheet" crossorigin href="/${esc(css)}" />`)
    }
  }
  visit(`src/pages/${name}.tsx`)
  return [...new Set(tags)].join('\n    ')
}

function pageHtml(template: string, seo: PageSeo, body: string, path: string) {
  const start = template.indexOf('<!-- seo:start -->')
  const end = template.indexOf('<!-- seo:end -->')
  if (start < 0 || end < 0) throw new Error('index.html is missing the SEO markers')
  const preloads = routePreloads(path, template)
  const head = `${template.slice(0, start)}<!-- seo:start -->\n    ${renderHead(seo)}\n    ${template.slice(end)}`.replace(
    '</head>',
    () => `${preloads}\n  </head>`,
  )
  if (!head.includes('<div id="root"></div>')) throw new Error('index.html is missing the empty root element')
  return head.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
}

function write(file: string, content: string) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}

async function main() {
  const template = readFileSync(join(dist, 'index.html'), 'utf8')
  await socialImages()
  const paths = [...expectedSitemapPaths(contentSource), '/search']
  for (const path of paths) {
    const seo = seoForPath(path)
    const image = join(dist, seo.image.src)
    if (!existsSync(image)) throw new Error(`Missing social image for ${path}: ${seo.image.src}`)
    const file = path === '/' ? join(dist, 'index.html') : join(dist, `${path.slice(1)}.html`)
    write(file, pageHtml(template, seo, staticBody(path, seo), path))
  }
  const missing = notFoundSeo()
  write(join(dist, '404.html'), pageHtml(template, missing, staticBody('/404', missing), '/404'))
  write(join(dist, 'sitemap.xml'), renderSitemap())
  rmSync(join(dist, '.vite'), { recursive: true, force: true })
  console.log(`Prerendered ${paths.length} routes and 404.html`)
}

await main()
