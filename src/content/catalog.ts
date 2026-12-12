import type { Article, ArticleContent, ContentItem, VideoContent, VideoItem } from '../types/content.ts'

export function videoToContent(video: VideoItem): VideoContent {
  return {
    type: 'video',
    id: video.id,
    slug: video.slug,
    title: video.title,
    summary: video.excerpt,
    categoryId: video.categoryId,
    topicId: video.topicId,
    cover: { src: video.poster, alt: video.posterAlt, focus: video.posterFocus },
    featured: video.featured,
    status: video.status,
    source: video.source ?? '',
    duration: video.duration,
  }
}

export function articleToContent(article: Article): ArticleContent {
  return {
    type: 'article',
    id: article.id,
    slug: article.slug,
    title: article.title,
    summary: article.excerpt,
    categoryId: article.categoryId,
    topicId: article.topicId,
    cover: { src: article.featuredImage, alt: article.title },
    featured: article.isFeatured,
    status: article.status,
    author: article.author,
    body: article.content,
  }
}

/** Catalog order is the editorial display order. */
export function buildCatalog(
  videos: VideoItem[],
  articles: Article[],
  infographics: ContentItem[],
): ContentItem[] {
  return [...videos.map(videoToContent), ...articles.map(articleToContent), ...infographics]
}
