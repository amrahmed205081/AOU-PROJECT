import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { ArticleContent, InfographicContent } from '../../types/content.ts'
import { typeAction, typeLabel } from './labels.ts'

interface ContentCardProps {
  item: ArticleContent | InfographicContent
  /** Hide the category kicker where the surrounding section already names it. */
  hideCategory?: boolean
}

export function ContentCard({ item, hideCategory }: ContentCardProps) {
  const category = getCategoryById(item.categoryId)
  const image = item.cover.src ? item.cover.thumbnail ?? item.cover.src : undefined
  const kicker = !hideCategory && category ? category.name : typeLabel[item.type]
  const classes = ['card', image ? 'card--media' : 'card--text', item.cover.fit === 'contain' ? 'card--contained' : '']

  return (
    <article className={classes.filter(Boolean).join(' ')} data-category={item.categoryId}>
      <Link className="card__link" to={itemPath(item)}>
        {image ? (
          <div className="card__media">
            <img
              src={image}
              alt={item.cover.alt}
              loading="lazy"
              decoding="async"
              style={item.cover.focus ? { objectPosition: item.cover.focus } : undefined}
            />
          </div>
        ) : (
          <span className="card__mark" aria-hidden="true">
            {category?.name.replace(/^ال/, '').charAt(0) ?? 'ض'}
          </span>
        )}
        <div className="card__body">
          <span className="card__kicker">{kicker}</span>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
          <span className="card__more">
            {typeAction[item.type]}
            <ArrowLeft size={15} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  )
}
