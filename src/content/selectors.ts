import { articles } from '../data/articles.ts'
import { categories, getCategoryById } from '../data/categories.ts'
import { infographics } from '../data/infographics.ts'
import { homeLink, siteLinks, utilityLinks } from '../data/navigation.ts'
import { topics } from '../data/topics.ts'
import { getVideoById, videos } from '../data/videos.ts'
import type { ContentItem, ContentType, InfographicContent, NavItem } from '../types/content.ts'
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

export function getCategoryGallery(categoryId: string): InfographicContent[] {
  const used = new Set<string>()
  for (const item of getPublished('article')) {
    if (item.type !== 'article') continue
    if (item.cover.src) used.add(item.cover.src)
    for (const block of item.blocks ?? []) {
      if (block.type === 'image') used.add(block.image.src)
    }
  }
  return (getCategoryItems(categoryId, 'infographic') as InfographicContent[]).filter(
    (item) => item.categoryGallery && !used.has(item.image.src),
  )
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

export interface CarouselPick {
  type: ContentType
  id: string
}

/**
 * Curated mixed slides for the home carousel. Infographics open in the image
 * viewer, so they only need to be published. A missing pick is replaced by an
 * unused item of the same type whose category differs from both neighbours.
 */
export function getCarouselSlides(picks: CarouselPick[], exclude: ReadonlySet<string> = new Set()) {
  const pool = getPublished().filter(
    (item) => item.cover.src && !exclude.has(item.id) && (item.type === 'infographic' || isReachable(item)),
  )
  const byId = new Map(pool.map((item) => [item.id, item]))
  const slides: ContentItem[] = []
  picks.forEach((pick, index) => {
    const picked = byId.get(pick.id)
    if (picked?.type === pick.type && !slides.includes(picked)) {
      slides.push(picked)
      return
    }
    const neighbours = [slides.at(-1)?.categoryId, byId.get(picks[index + 1]?.id ?? '')?.categoryId]
    const replacement = pool.find(
      (item) =>
        item.type === pick.type &&
        !slides.includes(item) &&
        !picks.some((entry) => entry.id === item.id) &&
        !neighbours.includes(item.categoryId),
    )
    if (replacement) slides.push(replacement)
  })
  return slides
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
