import { articles } from '../data/articles.ts'
import { categories, getCategoryById } from '../data/categories.ts'
import { infographics } from '../data/infographics.ts'
import { homeLink, siteLinks, utilityLinks } from '../data/navigation.ts'
import { topics } from '../data/topics.ts'
import { getVideoById, videos } from '../data/videos.ts'
import type { ContentItem, ContentType, NavItem } from '../types/content.ts'
import { normalizeArabic } from '../utils/format.ts'
import { buildCatalog } from './catalog.ts'
import { categoryPath, itemPath } from './routes.ts'
import { type ContentSource, publicItems, resolvePath, visibleCategories, visibleTopics } from './rules.ts'
import type { CheckedLink } from './validate.ts'

export const contentSource: ContentSource = {
  categories,
  topics,
  items: buildCatalog(videos, articles, infographics),
}

export function getPublished(type?: ContentType) {
  return publicItems(contentSource, type)
}

export function getVisibleCategories() {
  return visibleCategories(contentSource)
}

export function getVisibleTopics(categoryId: string) {
  return visibleTopics(contentSource, categoryId)
}

export function getCategoryItems(categoryId: string, type?: ContentType) {
  return getPublished(type).filter((item) => item.categoryId === categoryId)
}

export function getTopicItems(topicId: string, type?: ContentType) {
  return getPublished(type).filter((item) => item.topicId === topicId)
}

export function getFeatured(limit?: number) {
  const featured = getPublished().filter((item) => item.featured)
  return limit === undefined ? featured : featured.slice(0, limit)
}

export function getPublishedBySlug(type: ContentType, slug: string) {
  return getPublished(type).find((item) => item.slug === slug)
}

export function isPathReachable(path: string) {
  return resolvePath(path, contentSource).ok
}

/** Videos open in the lightbox; other types need a live, non-empty detail page. */
export function isReachable(item: ContentItem) {
  if (item.type === 'video') return Boolean(getVideoById(item.id))
  return isPathReachable(itemPath(item))
}

export function getReachable(type?: ContentType) {
  return getPublished(type).filter(isReachable)
}

/** The visible topic for an item, if it has one. */
export function getItemTopic(item: Pick<ContentItem, 'categoryId' | 'topicId'>) {
  if (!item.topicId) return undefined
  return getVisibleTopics(item.categoryId).find((topic) => topic.id === item.topicId)
}

export function getMainNav(): NavItem[] {
  return [homeLink, ...getVisibleCategories().map((category) => ({ label: category.name, to: categoryPath(category) }))]
}

/** Every fixed link rendered in the header and footer. */
export const currentLinks: CheckedLink[] = [...getMainNav(), ...utilityLinks, ...siteLinks].map((item) => ({
  label: `nav: ${item.label}`,
  path: item.to,
}))

export function searchContent(query: string) {
  const needle = normalizeArabic(query)
  const items = getReachable()
  if (!needle) return items
  return items.filter((item) => {
    const category = getCategoryById(item.categoryId)?.name ?? ''
    const topic = getItemTopic(item)?.name ?? ''
    return normalizeArabic(`${item.title} ${item.summary} ${category} ${topic}`).includes(needle)
  })
}
