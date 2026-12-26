import type { Category, ContentItem, ContentType, Topic } from '../types/content.ts'
import { liveRouteKinds, parsePath, type RouteKind } from './routes.ts'

export interface ContentSource {
  categories: Category[]
  topics: Topic[]
  items: ContentItem[]
}

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Category and topic slugs: Arabic letters (no diacritics or tatweel) or a-z/0-9, joined by single hyphens. */
export const sectionSlugPattern =
  /^[\u0621-\u063A\u0641-\u064Aa-z0-9]+(?:-[\u0621-\u063A\u0641-\u064Aa-z0-9]+)*$/

const blank = (value: unknown) => typeof value !== 'string' || value.trim() === ''

/** Names of required fields that are missing or invalid for a public item. */
export function missingFields(item: ContentItem): string[] {
  const missing: string[] = []
  if (blank(item.id)) missing.push('id')
  if (blank(item.slug) || !slugPattern.test(item.slug)) missing.push('slug')
  if (blank(item.title)) missing.push('title')
  const gallery = item.type === 'infographic' && item.categoryGallery === true
  const imported = item.type === 'article' && item.imported === true
  if (!gallery && blank(item.summary)) missing.push('summary')
  if (blank(item.categoryId)) missing.push('categoryId')
  const noCover = imported && blank(item.cover?.src) && blank(item.cover?.alt)
  if (!noCover) {
    if (blank(item.cover?.src)) missing.push('cover.src')
    if (blank(item.cover?.alt)) missing.push('cover.alt')
  }
  if (item.type === 'video' && !/^https:\/\/\S+$/.test(item.source)) missing.push('source')
  if (item.type === 'article') {
    if (!imported && blank(item.author)) missing.push('author')
    if (imported && item.author !== undefined && blank(item.author)) missing.push('author')
    if (!item.body.some((paragraph) => !blank(paragraph))) missing.push('body')
    for (const block of item.blocks ?? []) {
      if (block.type === 'image') {
        const image = block.image
        if (blank(image.src) || blank(image.alt) || !(image.width > 0) || !(image.height > 0)) {
          missing.push('blocks.image')
        }
      }
    }
  }
  if (item.type === 'infographic') {
    if (blank(item.image?.src)) missing.push('image.src')
    if (!(item.image?.width > 0) || !(item.image?.height > 0)) missing.push('image.size')
    if (blank(item.textAlternative)) missing.push('textAlternative')
  }
  return missing
}

export function isPublic(item: ContentItem, source: ContentSource) {
  if (item.status !== 'published') return false
  if (missingFields(item).length > 0) return false
  if (!source.categories.some((category) => category.id === item.categoryId)) return false
  if (item.topicId) {
    const topic = source.topics.find((entry) => entry.id === item.topicId)
    if (!topic || topic.categoryId !== item.categoryId) return false
  }
  return true
}

export function publicItems(source: ContentSource, type?: ContentType) {
  return source.items.filter((item) => isPublic(item, source) && (!type || item.type === type))
}

export function visibleTopics(source: ContentSource, categoryId: string) {
  const used = new Set(
    publicItems(source)
      .filter((item) => item.categoryId === categoryId && item.topicId)
      .map((item) => item.topicId),
  )
  return source.topics.filter((topic) => topic.categoryId === categoryId && used.has(topic.id))
}

export function visibleCategories(source: ContentSource) {
  const used = new Set(publicItems(source).map((item) => item.categoryId))
  return source.categories.filter((category) => used.has(category.id) || category.visibleWhenEmpty)
}

export type Resolution =
  | { ok: true; kind: RouteKind }
  | { ok: false; reason: 'unknown-route' | 'route-not-live' | 'not-found' | 'empty' }

/** Whether a public link to `path` would land on a real, non-empty page. */
export function resolvePath(path: string, source: ContentSource): Resolution {
  const parsed = parsePath(path)
  if (!parsed) return { ok: false, reason: 'unknown-route' }
  if (!liveRouteKinds.has(parsed.kind)) return { ok: false, reason: 'route-not-live' }

  switch (parsed.kind) {
    case 'videos':
      return publicItems(source, 'video').length > 0 ? { ok: true, kind: 'videos' } : { ok: false, reason: 'empty' }
    case 'category': {
      const category = source.categories.find((entry) => entry.slug === parsed.categorySlug)
      if (!category) return { ok: false, reason: 'not-found' }
      return visibleCategories(source).includes(category)
        ? { ok: true, kind: 'category' }
        : { ok: false, reason: 'empty' }
    }
    case 'topic': {
      const category = source.categories.find((entry) => entry.slug === parsed.categorySlug)
      const topic = category && source.topics.find((entry) => entry.categoryId === category.id && entry.slug === parsed.topicSlug)
      if (!category || !topic) return { ok: false, reason: 'not-found' }
      return visibleTopics(source, category.id).includes(topic)
        ? { ok: true, kind: 'topic' }
        : { ok: false, reason: 'empty' }
    }
    case 'video':
    case 'article':
    case 'infographic': {
      const found = publicItems(source, parsed.kind).some((item) => item.slug === parsed.slug)
      return found ? { ok: true, kind: parsed.kind } : { ok: false, reason: 'not-found' }
    }
    default:
      return { ok: true, kind: parsed.kind }
  }
}
