import { categoryPath, itemPath, topicPath } from './routes.ts'
import {
  type ContentSource,
  isPublic,
  missingFields,
  publicItems,
  resolvePath,
  sectionSlugPattern,
  visibleCategories,
  visibleTopics,
} from './rules.ts'

export interface ContentIssue {
  level: 'error' | 'warning'
  code: string
  message: string
  ref?: string
}

export interface CheckedLink {
  label: string
  path: string
  /** Hand-maintained links slated for replacement: reported as warnings. */
  legacy?: boolean
}

function duplicates(values: string[]) {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const value of values) {
    if (seen.has(value)) repeated.add(value)
    seen.add(value)
  }
  return [...repeated]
}

export function validateContent(source: ContentSource, links: CheckedLink[] = []): ContentIssue[] {
  const issues: ContentIssue[] = []
  const error = (code: string, message: string, ref?: string) => issues.push({ level: 'error', code, message, ref })
  const warning = (code: string, message: string, ref?: string) => issues.push({ level: 'warning', code, message, ref })

  const categoryIds = new Set(source.categories.map((category) => category.id))
  for (const id of duplicates(source.categories.map((category) => category.id))) {
    error('duplicate-category-id', `Category id "${id}" is used more than once`, id)
  }
  for (const slug of duplicates(source.categories.map((category) => category.slug))) {
    error('duplicate-category-slug', `Category slug "${slug}" is used more than once`, slug)
  }
  for (const category of source.categories) {
    if (!sectionSlugPattern.test(category.slug)) error('invalid-slug', `Category slug "${category.slug}" is not URL-safe`, category.id)
  }

  for (const id of duplicates(source.topics.map((topic) => topic.id))) {
    error('duplicate-topic-id', `Topic id "${id}" is used more than once`, id)
  }
  for (const key of duplicates(source.topics.map((topic) => `${topic.categoryId}/${topic.slug}`))) {
    error('duplicate-topic-slug', `Topic slug "${key}" is used more than once in its category`, key)
  }
  for (const topic of source.topics) {
    if (!categoryIds.has(topic.categoryId)) {
      error('topic-invalid-category', `Topic "${topic.id}" points to unknown category "${topic.categoryId}"`, topic.id)
    }
    if (!sectionSlugPattern.test(topic.slug)) error('invalid-slug', `Topic slug "${topic.slug}" is not URL-safe`, topic.id)
  }

  for (const id of duplicates(source.items.map((item) => item.id))) {
    error('duplicate-item-id', `Content id "${id}" is used more than once`, id)
  }
  for (const key of duplicates(source.items.map((item) => `${item.type}/${item.slug}`))) {
    error('duplicate-item-slug', `Content slug "${key}" is used more than once`, key)
  }

  for (const item of source.items) {
    if (!categoryIds.has(item.categoryId)) {
      error('item-invalid-category', `"${item.id}" points to unknown category "${item.categoryId}"`, item.id)
    }
    if (item.topicId) {
      const topic = source.topics.find((entry) => entry.id === item.topicId)
      if (!topic) {
        error('item-invalid-topic', `"${item.id}" points to unknown topic "${item.topicId}"`, item.id)
      } else if (topic.categoryId !== item.categoryId) {
        error(
          'item-topic-category-mismatch',
          `"${item.id}" is in category "${item.categoryId}" but its topic "${topic.id}" belongs to "${topic.categoryId}"`,
          item.id,
        )
      }
    }
    if (item.status === 'published') {
      const missing = missingFields(item)
      if (missing.length > 0) {
        error('published-missing-fields', `Published "${item.id}" is missing or has invalid: ${missing.join(', ')}`, item.id)
      }
    }
  }

  const publicVideos = publicItems(source, 'video')
  for (const media of duplicates(publicVideos.map((item) => (item.type === 'video' ? item.source : '')))) {
    const ids = publicVideos.filter((item) => item.type === 'video' && item.source === media).map((item) => item.id)
    error('duplicate-public-media', `Published items share one media file: ${ids.join(', ')}`, media)
  }

  for (const topic of source.topics) {
    if (categoryIds.has(topic.categoryId) && !visibleTopics(source, topic.categoryId).includes(topic)) {
      warning('topic-empty', `Topic "${topic.id}" has no published content and is hidden`, topic.id)
    }
  }
  const shown = visibleCategories(source)
  for (const category of source.categories) {
    if (!shown.includes(category)) {
      warning('category-empty', `Category "${category.id}" has no published content and is hidden`, category.id)
    }
  }

  const generated: CheckedLink[] = [
    ...shown.map((category) => ({ label: `category ${category.id}`, path: categoryPath(category) })),
    ...shown.flatMap((category) =>
      visibleTopics(source, category.id).map((topic) => ({ label: `topic ${topic.id}`, path: topicPath(category, topic) })),
    ),
    ...source.items.filter((item) => isPublic(item, source)).map((item) => {
      if (item.type === 'infographic' && item.categoryGallery) {
        const category = source.categories.find((entry) => entry.id === item.categoryId)
        return { label: item.id, path: category ? categoryPath(category) : itemPath(item) }
      }
      return { label: item.id, path: itemPath(item) }
    }),
  ]
  const pending = new Map<string, number>()
  for (const link of generated) {
    const result = resolvePath(link.path, source)
    if (result.ok) continue
    if (result.reason === 'route-not-live') {
      const kind = link.path.split('/')[1]
      pending.set(kind, (pending.get(kind) ?? 0) + 1)
    } else {
      error('broken-generated-link', `Generated link for ${link.label} (${link.path}) is ${result.reason}`, link.path)
    }
  }
  for (const [kind, count] of pending) {
    warning('route-pending', `${count} published item(s) need the /${kind}/ route before they can be linked`, kind)
  }

  for (const link of links) {
    const result = resolvePath(link.path, source)
    if (result.ok) continue
    const message = `Link "${link.label}" (${link.path}) is ${result.reason}`
    if (link.legacy) warning('legacy-link', message, link.path)
    else error('broken-link', message, link.path)
  }

  return issues
}

export function summarize(issues: ContentIssue[]) {
  return {
    errors: issues.filter((issue) => issue.level === 'error'),
    warnings: issues.filter((issue) => issue.level === 'warning'),
  }
}
