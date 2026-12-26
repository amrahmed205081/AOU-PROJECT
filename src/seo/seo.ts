import { categoryPath, itemPath, topicPath } from '../content/routes.ts'
import { siteSettings } from '../data/siteSettings.ts'
import type { ArticleContent, Category, ContentItem, Topic } from '../types/content.ts'
import { articleSeoCopy } from './articleSeo.ts'
import { categorySeo } from './categorySeo.ts'

export type JsonLd = Record<string, unknown>

export interface SeoImage {
  src: string
  width: number
  height: number
  alt: string
}

/** Everything a page declares to search engines and social previews. */
export interface PageSeo {
  title: string
  description: string
  /** Site-relative canonical path; null for pages that must not declare one (not found). */
  path: string | null
  image: SeoImage
  type: 'website' | 'article'
  robots: string
  jsonLd: JsonLd | null
}

export const robotsIndex = 'index, follow, max-image-preview:large'
export const robotsNoIndex = 'noindex, follow'
const ogSize = { width: 1200, height: 630 }
const brand = siteSettings.brandName
const origin = siteSettings.url
const organizationId = `${origin}/#organization`
const websiteId = `${origin}/#website`
const descriptionLimit = 158
const minSummary = 70

export function absoluteUrl(path: string) {
  return new URL(path, origin).href
}

function withBrand(title: string) {
  return `${title} | ${brand}`
}

function clip(text: string, limit = descriptionLimit) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean
  const cut = clean.slice(0, limit)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s،,:؛.]+$/, '')}…`
}

const homeImage: SeoImage = { src: siteSettings.ogImage, ...ogSize, alt: siteSettings.logoAlt }

/** Social preview for a section: a 1200×630 frame of its artwork. */
export function categoryImage(category: Category): SeoImage {
  return { src: `/images/og/category-${category.id}.jpg`, ...ogSize, alt: `${category.name} — ${brand}` }
}

/** The article's own cover, or the first image inside it. */
export function articleSourceImage(article: ArticleContent) {
  if (article.cover.src) return { src: article.cover.src, alt: article.cover.alt || article.title }
  const block = article.blocks?.find((entry) => entry.type === 'image')
  return block?.type === 'image' ? { src: block.image.src, alt: block.image.alt || article.title } : undefined
}

/** Articles with their own image preview it; others fall back to their section. */
export function articleImage(article: ArticleContent, category: Category): SeoImage {
  const source = articleSourceImage(article)
  if (!source) return categoryImage(category)
  return { src: `/images/og/${article.slug}.jpg`, ...ogSize, alt: source.alt }
}

export function articleAuthor(article: ArticleContent) {
  return article.author ?? article.attribution?.replace(/^كتابة:\s*/, '')
}

/** The editorial excerpt, or the article's opening text when the excerpt is a fragment. */
export function articleDescription(article: ArticleContent) {
  const override = articleSeoCopy[article.slug]?.description
  if (override) return override
  const summary = article.summary.trim()
  if (summary.length >= minSummary && !/[:،؛]$/.test(summary)) return clip(summary)
  const texts = article.blocks
    ? article.blocks.flatMap((block) => {
        if (block.type === 'paragraph' || block.type === 'quote') return [block.text]
        if (block.type === 'list') return block.items.map((item) => item.text)
        return []
      })
    : article.body
  return clip(texts.join(' ') || summary)
}

function organization(): JsonLd {
  const sameAs = Object.values(siteSettings.social).filter(Boolean)
  return {
    '@type': 'Organization',
    '@id': organizationId,
    name: brand,
    alternateName: siteSettings.slogan,
    url: `${origin}/`,
    logo: { '@type': 'ImageObject', url: absoluteUrl(siteSettings.logo), width: 1024, height: 1024 },
    description: siteSettings.homeDescription,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }
}

function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': websiteId,
    url: `${origin}/`,
    name: brand,
    alternateName: siteSettings.slogan,
    inLanguage: 'ar',
    publisher: { '@id': organizationId },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${origin}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
}

function webPage(type: string, seo: Pick<PageSeo, 'title' | 'description' | 'image'>, path: string, extra: JsonLd = {}): JsonLd {
  const url = absoluteUrl(path)
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: seo.title,
    description: seo.description,
    inLanguage: 'ar',
    isPartOf: { '@id': websiteId },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: absoluteUrl(seo.image.src),
      width: seo.image.width,
      height: seo.image.height,
    },
    ...extra,
  }
}

function breadcrumbs(path: string, trail: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: [{ name: 'الرئيسية', path: '/' }, ...trail].map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  }
}

function graph(...nodes: JsonLd[]): JsonLd {
  return { '@context': 'https://schema.org', '@graph': [organization(), website(), ...nodes] }
}

export function homeSeo(): PageSeo {
  const base = { title: siteSettings.homeTitle, description: siteSettings.homeDescription, image: homeImage }
  return {
    ...base,
    path: '/',
    type: 'website',
    robots: robotsIndex,
    jsonLd: graph(webPage('WebPage', base, '/', { about: { '@id': organizationId } })),
  }
}

/** Section or topic page; `items` are the reachable items it lists. */
export function categorySeoFor(category: Category, items: ContentItem[], topic?: Topic): PageSeo {
  const path = topic ? topicPath(category, topic) : categoryPath(category)
  const copy = categorySeo[category.id]
  const title = topic ? withBrand(`${topic.name} | ${category.name}`) : withBrand(copy?.title ?? category.name)
  const description = topic
    ? clip(`«${topic.name}» من قسم ${category.name} في ${brand}: ${items.map((item) => item.title).join('، ')}`)
    : copy?.description ?? clip(category.description)
  const base = { title, description, image: categoryImage(category) }
  const articles = items.filter((item) => item.type === 'article')
  const trail = [
    { name: category.name, path: categoryPath(category) },
    ...(topic ? [{ name: topic.name, path }] : []),
  ]
  return {
    ...base,
    path,
    type: 'website',
    robots: robotsIndex,
    jsonLd: graph(
      webPage('CollectionPage', base, path, {
        breadcrumb: { '@id': `${absoluteUrl(path)}#breadcrumb` },
        ...(articles.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: articles.length,
                itemListElement: articles.map((item, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  url: absoluteUrl(itemPath(item)),
                  name: item.title,
                })),
              },
            }
          : {}),
      }),
      breadcrumbs(path, trail),
    ),
  }
}

export function articleSeo(article: ArticleContent, category: Category, topic?: Topic): PageSeo {
  const path = itemPath(article)
  const url = absoluteUrl(path)
  const description = articleDescription(article)
  const image = articleImage(article, category)
  const author = articleAuthor(article)
  const source = articleSourceImage(article)
  const images = [absoluteUrl(image.src), absoluteUrl(source?.src || category.background || category.image)]
  const trail = [
    { name: category.name, path: categoryPath(category) },
    ...(topic ? [{ name: topic.name, path: topicPath(category, topic) }] : []),
    { name: article.title, path },
  ]
  return {
    title: withBrand(articleSeoCopy[article.slug]?.title ?? article.title),
    description,
    path,
    image,
    type: 'article',
    robots: robotsIndex,
    jsonLd: graph(
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: article.title,
        description,
        image: [...new Set(images)],
        ...(author ? { author: { '@type': 'Person', name: author } } : {}),
        ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
        publisher: { '@id': organizationId },
        mainEntityOfPage: url,
        url,
        inLanguage: 'ar',
        articleSection: category.name,
        isPartOf: { '@id': websiteId },
      },
      breadcrumbs(path, trail),
    ),
  }
}

type StaticPage = 'videos' | 'about' | 'contact' | 'contribute'

const staticCopy: Record<StaticPage, { title: string; description: string; type: string }> = {
  videos: {
    title: 'معرض الفيديو',
    description:
      'مقاطع مصوّرة من لسان الضاد عن اللغة العربية ولهجاتها وأمثالها وأعلامها: استطلاعات شارع وحوارات وحكايات من التراث، تُعرض داخل الموقع.',
    type: 'CollectionPage',
  },
  about: {
    title: 'من نحن',
    description:
      'لسان الضاد منصة ثقافية رقمية تحتفي باللغة العربية وتبرز جمالها وتنوعها، وتجمع موضوعات عن اللهجات والأمثال والتراث والظواهر اللغوية. مشروع تخرج بكلية الإعلام.',
    type: 'AboutPage',
  },
  contact: {
    title: 'اتصل بنا',
    description: 'تواصل مع فريق لسان الضاد بالاقتراحات والملاحظات حول محتوى البوابة الثقافية عن اللغة العربية.',
    type: 'ContactPage',
  },
  contribute: {
    title: 'شارك معنا',
    description: 'شارك لسان الضاد باقتراح لغوي أو ثقافي، أو بفكرة لموضوع عن اللغة العربية وتراثها.',
    type: 'WebPage',
  },
}

export function staticSeo(page: StaticPage): PageSeo {
  const copy = staticCopy[page]
  const path = `/${page}`
  const base = { title: withBrand(copy.title), description: copy.description, image: homeImage }
  return {
    ...base,
    path,
    type: 'website',
    robots: robotsIndex,
    jsonLd: graph(webPage(copy.type, base, path), breadcrumbs(path, [{ name: copy.title, path }])),
  }
}

/** Search results are useful to visitors but stay out of the index. */
export function searchSeo(query: string): PageSeo {
  return {
    title: withBrand(query ? `نتائج البحث: ${query}` : 'بحث'),
    description: `ابحث في مقالات ${brand} ومقاطعه المصوّرة وأقسامه عن اللغة العربية وثقافتها.`,
    path: '/search',
    image: homeImage,
    type: 'website',
    robots: robotsNoIndex,
    jsonLd: null,
  }
}

export function notFoundSeo(title = 'الصفحة غير موجودة'): PageSeo {
  return {
    title: withBrand(title),
    description: `تعذر العثور على هذه الصفحة في ${brand}.`,
    path: null,
    image: homeImage,
    type: 'website',
    robots: robotsNoIndex,
    jsonLd: null,
  }
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Serialized JSON-LD that is safe inside a <script> element. */
export function jsonLdText(data: JsonLd) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export interface HeadTag {
  kind: 'meta' | 'link'
  attribute: 'name' | 'property' | 'rel'
  key: string
  value: string
}

/** Head tags in document order; shared by the client hook and the build-time renderer. */
export function headTags(seo: PageSeo): HeadTag[] {
  const meta = (attribute: 'name' | 'property', key: string, value: string): HeadTag => ({ kind: 'meta', attribute, key, value })
  const url = seo.path ? absoluteUrl(seo.path) : null
  const image = absoluteUrl(seo.image.src)
  return [
    meta('name', 'description', seo.description),
    meta('name', 'robots', seo.robots),
    ...(url ? [{ kind: 'link', attribute: 'rel', key: 'canonical', value: url } satisfies HeadTag] : []),
    meta('property', 'og:site_name', brand),
    meta('property', 'og:locale', 'ar_EG'),
    meta('property', 'og:type', seo.type),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    ...(url ? [meta('property', 'og:url', url)] : []),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', String(seo.image.width)),
    meta('property', 'og:image:height', String(seo.image.height)),
    meta('property', 'og:image:alt', seo.image.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', seo.title),
    meta('name', 'twitter:description', seo.description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', seo.image.alt),
  ]
}

export function renderHead(seo: PageSeo) {
  const lines = [`<title>${escapeHtml(seo.title)}</title>`]
  for (const tag of headTags(seo)) {
    lines.push(
      tag.kind === 'link'
        ? `<link rel="${tag.key}" href="${escapeHtml(tag.value)}" />`
        : `<meta ${tag.attribute}="${tag.key}" content="${escapeHtml(tag.value)}" />`,
    )
  }
  if (seo.jsonLd) lines.push(`<script type="application/ld+json" data-seo-jsonld>${jsonLdText(seo.jsonLd)}</script>`)
  return lines.join('\n    ')
}
