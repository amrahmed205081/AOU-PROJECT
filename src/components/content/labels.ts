import type { ContentType } from '../../types/content.ts'

export const typeLabel: Record<ContentType, string> = {
  video: 'فيديو',
  article: 'مقال',
  infographic: 'إنفوجرافيك',
}

export const typePlural: Record<ContentType, string> = {
  video: 'فيديوهات',
  article: 'مقالات',
  infographic: 'إنفوجرافيك',
}

export const typeAction: Record<ContentType, string> = {
  video: 'شاهد المقطع',
  article: 'اقرأ المزيد',
  infographic: 'اعرض الإنفوجرافيك',
}
