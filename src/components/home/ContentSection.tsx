import type { ReactNode } from 'react'
import type { ArticleContent, InfographicContent } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'
import { ContentCard } from '../content/ContentCard.tsx'

interface ContentSectionProps {
  id: string
  title: string
  icon: ReactNode
  items: (ArticleContent | InfographicContent)[]
}

export function ContentSection({ id, title, icon, items }: ContentSectionProps) {
  if (items.length === 0) return null

  return (
    <section className="band" aria-labelledby={id} data-reveal="soft">
      <SectionHeading id={id} title={title} icon={icon} />
      <div className="cards cards--wide">
        {items.map((item) => (
          <ContentCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
