import { Sparkles } from 'lucide-react'
import { getCategoryById } from '../../data/categories.ts'
import type { ContentItem } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'
import { ItemAction } from '../content/ItemAction.tsx'
import { typeAction, typeLabel } from '../content/labels.ts'

interface LatestAdditionsProps {
  items: ContentItem[]
  onOpenVideo: (item: ContentItem) => void
}

export function LatestAdditions({ items, onOpenVideo }: LatestAdditionsProps) {
  if (items.length === 0) return null

  return (
    <section className="panel" aria-labelledby="latest-additions">
      <SectionHeading id="latest-additions" title="أحدث الإضافات" icon={<Sparkles size={18} aria-hidden="true" />} />
      <ol>
        {items.map((item) => {
          const category = getCategoryById(item.categoryId)
          return (
            <li className="rank-item latest-item" key={item.id}>
              <ItemAction item={item} onOpenVideo={onOpenVideo} className="latest-item__thumb" decorative>
                <img
                  src={item.cover.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={item.cover.focus ? { objectPosition: item.cover.focus } : undefined}
                />
              </ItemAction>
              <div className="latest-item__text">
                <h3>
                  <ItemAction item={item} onOpenVideo={onOpenVideo} label={`${typeAction[item.type]}: ${item.title}`}>
                    {item.title}
                  </ItemAction>
                </h3>
                <span className="meta">
                  {typeLabel[item.type]}
                  {category ? ` · ${category.name}` : ''}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
