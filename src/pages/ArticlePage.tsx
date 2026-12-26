import { ArrowLeft, UserRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Breadcrumb } from '../components/common/Breadcrumb.tsx'
import { ShareBar } from '../components/common/ShareBar.tsx'
import { ArticleBody } from '../components/content/ArticleBody.tsx'
import { ContentCard } from '../components/content/ContentCard.tsx'
import { categoryPath, topicPath } from '../content/routes.ts'
import { getItemTopic, getPublishedBySlug, getReachable } from '../content/selectors.ts'
import { getCategoryById } from '../data/categories.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { articleSeo, notFoundSeo } from '../seo/seo.ts'
import type { ArticleContent } from '../types/content.ts'

export function ArticlePage() {
  const { slug = '' } = useParams()
  const article = getPublishedBySlug('article', slug) as ArticleContent | undefined
  const category = article ? getCategoryById(article.categoryId) : undefined
  const topic = article ? getItemTopic(article) : undefined
  const siblings = article
    ? (getReachable('article') as ArticleContent[]).filter((item) => item.categoryId === article.categoryId)
    : []
  const position = article ? siblings.findIndex((item) => item.id === article.id) : -1
  // Continue from the current article so related links are spread across the whole section.
  const related = [...siblings.slice(position + 1), ...siblings.slice(0, Math.max(0, position))].slice(0, 3)

  usePageMeta(article && category ? articleSeo(article, category, topic) : notFoundSeo('المقال غير متاح'))

  if (!article || !category) {
    return (
      <div className="container page">
        <div className="empty">
          <h1>المقال غير متاح</h1>
          <Link className="btn" to="/">العودة إلى الرئيسية</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container page">
      <article className="article">
        <Breadcrumb
          items={[
            { label: 'الرئيسية', to: '/' },
            { label: category.name, to: categoryPath(category) },
            ...(topic ? [{ label: topic.name, to: topicPath(category, topic) }] : []),
            { label: article.title },
          ]}
        />
        <Link className="badge" to={topic ? topicPath(category, topic) : categoryPath(category)}>
          {topic ? topic.name : category.name}
        </Link>
        <h1 className="article__title">{article.title}</h1>
        {article.blocks ? (
          <>
            {article.author || article.attribution ? (
              <div className="article__meta article__meta--imported">
                <span className="article__author">
                  <UserRound size={17} aria-hidden="true" />
                  {article.author ? `كتابة: ${article.author}` : article.attribution}
                </span>
                {article.publishedAt ? <time dateTime={article.publishedAt}>{article.publishedAt}</time> : null}
              </div>
            ) : null}
            <ArticleBody blocks={article.blocks} />
          </>
        ) : (
          <>
            {article.author ? (
              <div className="article__meta">
                <span className="meta"><UserRound size={15} aria-hidden="true" />{article.author}</span>
              </div>
            ) : null}
            {article.cover.src ? (
              <figure className="article__figure">
                <img src={article.cover.src} alt={article.cover.alt} />
              </figure>
            ) : null}
            <div className="prose">
              {article.body.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </>
        )}
        <ShareBar title={article.title} />
        {related.length > 0 ? (
          <section className="related">
            <h2>مقالات ذات صلة</h2>
            <div className="cards">
              {related.map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
            <p className="related__all">
              <Link className="more" to={categoryPath(category)}>
                جميع مقالات قسم {category.name}
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </p>
          </section>
        ) : null}
      </article>
    </div>
  )
}
