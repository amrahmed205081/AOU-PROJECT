import { BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categoryPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { InfographicContent } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'
import { ExpandableImage } from './ExpandableImage.tsx'

interface InfographicGalleryProps {
  items: InfographicContent[]
  id: string
  title?: string
  /** Link each item to its category, for mixed-category presentations. */
  showCategory?: boolean
  className?: string
}

export function InfographicGallery({ items, id, title = 'معرض الإنفوجرافيك', showCategory, className }: InfographicGalleryProps) {
  if (items.length === 0) return null
  return (
    <section className={['band listing-group infographic-gallery', className].filter(Boolean).join(' ')} aria-labelledby={id}>
      <SectionHeading id={id} title={title} icon={<BarChart3 size={18} aria-hidden="true" />} />
      <div className="infographic-gallery__grid">
        {items.map((item) => {
          const category = showCategory ? getCategoryById(item.categoryId) : undefined
          return (
            <figure className="infographic-gallery__item" key={item.id} data-infographic={item.id}>
              <ExpandableImage
                src={item.image.src}
                thumbnail={item.cover.thumbnail}
                alt={item.cover.alt}
                width={item.image.width}
                height={item.image.height}
                caption={item.title}
              />
              <figcaption>
                {category ? (
                  <Link className="infographic-gallery__category" to={categoryPath(category)}>
                    {category.name}
                  </Link>
                ) : null}
                <span>{item.title}</span>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}
