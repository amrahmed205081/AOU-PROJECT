export type ContentType = 'video' | 'article' | 'infographic'
export type ContentStatus = 'published' | 'draft' | 'archived'

export interface Category {
  id: string
  slug: string
  name: string
  description: string
  image: string
  /** Stay in navigation when the category has no published content yet. */
  visibleWhenEmpty?: boolean
  /** Shown on the category page while it has no published content. */
  emptyMessage?: string
}

export interface Article {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string[]
  categoryId: string
  author: string
  publishedAt: string
  featuredImage: string
  videoId: string | null
  isFeatured: boolean
  isPopular: boolean
  status: ContentStatus
  topicId?: string
}

export interface VideoItem {
  id: string
  /** Stable public URL segment; never change once published. */
  slug: string
  title: string
  excerpt: string
  categoryId: string
  poster: string
  posterAlt: string
  /** CSS object-position for a better 16:9 crop, e.g. "center 30%". */
  posterFocus?: string
  /** Display duration such as "04:32". Null when unknown. */
  duration: string | null
  /**
   * Future hosted MP4 or HLS URL.
   * Null means the UI is in preview mode and must not invent a playable source.
   */
  source: string | null
  featured: boolean
  status: ContentStatus
  topicId?: string
}

/** A subheading. Always belongs to exactly one category. */
export interface Topic {
  id: string
  slug: string
  categoryId: string
  name: string
  description?: string
}

export interface ContentCover {
  src: string
  alt: string
  /** CSS object-position for the card crop. */
  focus?: string
}

interface ContentBase {
  id: string
  slug: string
  title: string
  summary: string
  categoryId: string
  topicId?: string
  cover: ContentCover
  featured: boolean
  status: ContentStatus
}

export interface VideoContent extends ContentBase {
  type: 'video'
  source: string
  duration: string | null
}

export interface ArticleContent extends ContentBase {
  type: 'article'
  author: string
  body: string[]
}

export interface InfographicContent extends ContentBase {
  type: 'infographic'
  image: { src: string; width: number; height: number }
  /** Full text equivalent of the graphic, for screen readers and search. */
  textAlternative: string
}

export type ContentItem = VideoContent | ArticleContent | InfographicContent

export interface NavItem {
  label: string
  to: string
}
