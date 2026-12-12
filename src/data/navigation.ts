import type { NavItem } from '../types/content.ts'

export const homeLink: NavItem = { label: 'الرئيسية', to: '/' }

export const utilityLinks: NavItem[] = [
  { label: 'من نحن', to: '/about' },
  { label: 'اتصل بنا', to: '/contact' },
  { label: 'شارك معنا', to: '/contribute' },
]

export const siteLinks: NavItem[] = [
  { label: 'معرض الفيديو', to: '/videos' },
  { label: 'بحث', to: '/search' },
]
