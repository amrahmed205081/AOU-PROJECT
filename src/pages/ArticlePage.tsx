import { UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Breadcrumb } from '../components/common/Breadcrumb.tsx'
import { ShareBar } from '../components/common/ShareBar.tsx'
import { ContentCard } from '../components/content/ContentCard.tsx'
import { categoryPath, itemPath, topicPath } from '../content/routes.ts'
import { getItemTopic, getPublishedBySlug, getReachable } from '../content/selectors.ts'
import { getCategoryById } from '../data/categories.ts'
import { siteSettings } from '../data/siteSettings.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import type { ArticleContent } from '../types/content.ts'

export function ArticlePage() {
  const { slug = '' } = useParams()
  const article = getPublishedBySlug('article', slug) as ArticleContent | undefined
  const category = article ? getCategoryById(article.categoryId) : undefined
  const topic = article ? getItemTopic(article) : undefined
  const related = article
    ? (getReachable('article') as ArticleContent[])
        .filter((item) => item.categoryId === article.categoryId && item.id !== article.id)
        .slice(0, 3)
    : []

  usePageMeta({
    title: article?.title ?? 'المقال',
    description: article?.summary ?? siteSettings.description,
    path: article ? itemPath(article) : '/article',
    image: article?.cover.src,
    type: 'article',
  })

  useEffect(() => {
    if (!article) return
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.summary,
      inLanguage: 'ar',
      author: { '@type': 'Organization', name: article.author },
      image: new URL(article.cover.src, siteSettings.url).href,
    })
    document.head.appendChild(script)
    return () => script.remove()
  }, [article])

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
        <div className="article__meta">
          <span className="meta"><UserRound size={15} aria-hidden="true" />{article.author}</span>
        </div>
        <figure className="article__figure">
          <img src={article.cover.src} alt={article.cover.alt} />
        </figure>
        <div className="prose">
          {article.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <ShareBar title={article.title} />
        {related.length > 0 ? (
          <section className="related">
            <h2>مقالات ذات صلة</h2>
            <div className="cards">
              {related.map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </div>
  )
}
