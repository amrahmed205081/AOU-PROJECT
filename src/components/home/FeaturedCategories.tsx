import { Star } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { categoryPath } from '../../content/routes.ts'
import type { Category } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'

export function FeaturedCategories({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null

  return (
    <section className="topics" aria-labelledby="featured-topics">
      <div data-reveal="fade">
        <SectionHeading title="موضوعات مميزة" icon={<Star size={18} aria-hidden="true" />} id="featured-topics" />
      </div>
      <div
        className="topics__grid"
        data-reveal="stagger"
        style={{ '--topic-count': categories.length } as CSSProperties}
      >
        {categories.map((category) => (
          <Link className="topic" key={category.id} to={categoryPath(category)}>
            <div className="topic__media">
              <img
                src={category.background ? category.background.replace(/\.webp$/, '-sm.webp') : category.image}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </div>
            <span>{category.name}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
