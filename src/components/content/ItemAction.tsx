import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { itemPath } from '../../content/routes.ts'
import type { ContentItem } from '../../types/content.ts'

interface ItemActionProps {
  item: ContentItem
  onOpenVideo: (item: ContentItem) => void
  className?: string
  /** Secondary duplicate of another action for the same item (e.g. a thumbnail). */
  decorative?: boolean
  label?: string
  tabIndex?: number
  children: ReactNode
}

export function ItemAction({ item, onOpenVideo, className, decorative, label, tabIndex, children }: ItemActionProps) {
  const a11y = decorative ? { tabIndex: -1, 'aria-hidden': true as const } : { 'aria-label': label, tabIndex }
  if (item.type === 'video') {
    return (
      <button className={['item-action', className].filter(Boolean).join(' ')} type="button" onClick={() => onOpenVideo(item)} {...a11y}>
        {children}
      </button>
    )
  }
  return (
    <Link className={className} to={itemPath(item)} {...a11y}>
      {children}
    </Link>
  )
}
