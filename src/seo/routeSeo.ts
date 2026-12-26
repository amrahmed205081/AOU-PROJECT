import { parsePath } from '../content/routes.ts'
import { resolvePath } from '../content/rules.ts'
import {
  contentSource,
  getCategoryGallery,
  getCategoryItems,
  getItemTopic,
  getPublishedBySlug,
  getTopicItems,
  isReachable,
} from '../content/selectors.ts'
import { getCategoryById, getCategoryBySlug } from '../data/categories.ts'
import { topics } from '../data/topics.ts'
import type { ArticleContent } from '../types/content.ts'
import { articleSeo, categorySeoFor, homeSeo, notFoundSeo, searchSeo, staticSeo, type PageSeo } from './seo.ts'

/** Build-time equivalent of the metadata each page declares in the browser. */
export function seoForPath(path: string): PageSeo {
  if (!resolvePath(path, contentSource).ok) return notFoundSeo()
  const parsed = parsePath(path)
  if (!parsed) return notFoundSeo()
  switch (parsed.kind) {
    case 'home':
      return homeSeo()
    case 'videos':
    case 'about':
    case 'contact':
    case 'contribute':
      return staticSeo(parsed.kind)
    case 'search':
      return searchSeo('')
    case 'category':
    case 'topic': {
      const category = getCategoryBySlug(parsed.categorySlug)
      if (!category) return notFoundSeo()
      const topic =
        parsed.kind === 'topic'
          ? topics.find((entry) => entry.categoryId === category.id && entry.slug === parsed.topicSlug)
          : undefined
      const items = (topic ? getTopicItems(topic.id) : getCategoryItems(category.id)).filter(isReachable)
      return categorySeoFor(category, items, topic)
    }
    case 'article': {
      const article = getPublishedBySlug('article', parsed.slug) as ArticleContent | undefined
      const category = article ? getCategoryById(article.categoryId) : undefined
      return article && category ? articleSeo(article, category, getItemTopic(article)) : notFoundSeo()
    }
    default:
      return notFoundSeo()
  }
}

export function categoryContent(path: string) {
  const parsed = parsePath(path)
  if (!parsed || (parsed.kind !== 'category' && parsed.kind !== 'topic')) return undefined
  const category = getCategoryBySlug(parsed.categorySlug)
  if (!category) return undefined
  const topic =
    parsed.kind === 'topic'
      ? topics.find((entry) => entry.categoryId === category.id && entry.slug === parsed.topicSlug)
      : undefined
  return {
    category,
    topic,
    items: (topic ? getTopicItems(topic.id) : getCategoryItems(category.id)).filter(isReachable),
    gallery: topic ? [] : getCategoryGallery(category.id),
  }
}
