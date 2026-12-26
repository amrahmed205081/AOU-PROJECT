import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { itemPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { ArticleContent } from '../../types/content.ts'

interface HomeLeadProps {
  /** The lead slot, e.g. the featured carousel. */
  children: ReactNode
  secondary: ArticleContent[]
}

function categoryName(item: ArticleContent) {
  return getCategoryById(item.categoryId)?.name ?? ''
}

export function HomeLead({ children, secondary }: HomeLeadProps) {
  return (
    <section className="lead" aria-label="الواجهة">
      <div className="lead__main">{children}</div>
      {secondary.length > 0 ? (
        <div className="lead__side">
          <h2 className="lead__side-title">مختارات المحرر</h2>
          <ol className="lead__list">
            {secondary.map((item) => {
              const thumb = item.cover.src ? item.cover.thumbnail ?? item.cover.src : undefined
              const name = categoryName(item)
              return (
                <li key={item.id} className="story" data-category={item.categoryId}>
                  <Link className="story__link" to={itemPath(item)}>
                    {thumb ? (
                      <span className="story__thumb">
                        <img src={thumb} alt={item.cover.alt} loading="lazy" decoding="async" />
                      </span>
                    ) : (
                      <span className="story__thumb story__thumb--mark" aria-hidden="true">
                        {name.replace(/^ال/, '').charAt(0)}
                      </span>
                    )}
                    <span className="story__text">
                      <span className="story__kicker">{name}</span>
                      <span className="story__title">{item.title}</span>
                      <span className="story__summary">{item.summary}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </div>
      ) : null}
    </section>
  )
}
