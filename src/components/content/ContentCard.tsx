import { Link } from 'react-router-dom'
import { itemPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { ArticleContent, InfographicContent } from '../../types/content.ts'
import { typeLabel } from './labels.ts'

export function ContentCard({ item }: { item: ArticleContent | InfographicContent }) {
  const category = getCategoryById(item.categoryId)

  return (
    <article className="card">
      <Link to={itemPath(item)}>
        <div className="card__media">
          <img
            src={item.cover.src}
            alt={item.cover.alt}
            loading="lazy"
            decoding="async"
            style={item.cover.focus ? { objectPosition: item.cover.focus } : undefined}
          />
          {category ? <span className="badge">{category.name}</span> : null}
        </div>
        <div className="card__body">
          <span className="meta">{typeLabel[item.type]}</span>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
        </div>
      </Link>
    </article>
  )
}
