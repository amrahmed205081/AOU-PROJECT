import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '../components/common/Breadcrumb.tsx'
import { ContentListing } from '../components/content/ContentListing.tsx'
import { InfographicGallery } from '../components/content/InfographicGallery.tsx'
import { typePlural } from '../components/content/labels.ts'
import { categoryPath, topicPath } from '../content/routes.ts'
import {
  getCategoryGallery,
  getCategoryItems,
  getTopicItems,
  getVisibleCategories,
  getVisibleTopics,
  isReachable,
} from '../content/selectors.ts'
import { getCategoryBySlug } from '../data/categories.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { categorySeoFor, notFoundSeo } from '../seo/seo.ts'
import type { ContentType } from '../types/content.ts'

const typeOrder: ContentType[] = ['video', 'article', 'infographic']

export function CategoryPage() {
  const { slug = '', topicSlug } = useParams()
  const [params, setParams] = useSearchParams()

  const found = getCategoryBySlug(slug)
  const category = found && getVisibleCategories().includes(found) ? found : undefined
  const topics = category ? getVisibleTopics(category.id) : []
  const topic = topicSlug ? topics.find((entry) => entry.slug === topicSlug) : undefined
  const available = Boolean(category) && (!topicSlug || Boolean(topic))

  const base = !available || !category ? [] : (topic ? getTopicItems(topic.id) : getCategoryItems(category.id)).filter(isReachable)
  const gallery = available && category && !topic ? getCategoryGallery(category.id) : []
  const types = typeOrder.filter(
    (type) => base.some((item) => item.type === type) || (type === 'infographic' && gallery.length > 0),
  )
  const requested = params.get('type')
  const activeType = types.length > 1 ? types.find((type) => type === requested) : undefined
  const items = activeType ? base.filter((item) => item.type === activeType) : base
  const stats = typeOrder
    .map((type) => ({
      type,
      count: base.filter((item) => item.type === type).length + (type === 'infographic' ? gallery.length : 0),
    }))
    .filter((stat) => stat.count > 0)

  usePageMeta(available && category ? categorySeoFor(category, base, topic) : notFoundSeo('القسم غير متاح'))

  if (!available || !category) {
    return (
      <div className="container page">
        <div className="empty">
          <h1>القسم غير متاح</h1>
          <Link className="btn" to="/">العودة إلى الرئيسية</Link>
        </div>
      </div>
    )
  }

  function chooseType(type?: ContentType) {
    setParams(type ? { type } : {}, { replace: true })
  }

  return (
    <div className="container page">
      {category.background ? (
        <section className="banner banner--art" data-category={category.id}>
          <div className="banner__art">
            <img src={category.background} alt={`صورة قسم ${category.name}`} width={1600} height={900} fetchPriority="high" decoding="async" />
          </div>
          <div className="banner__content">
            <span className="banner__kicker">{topic ? category.name : 'قسم'}</span>
            <h1>{topic ? topic.name : category.name}</h1>
            <p>{topic?.description ?? category.description}</p>
            {stats.length > 0 ? (
              <ul className="banner__stats" aria-label="محتوى القسم">
                {stats.map((stat) => (
                  <li key={stat.type}>
                    <strong>{stat.count}</strong>
                    <span>{typePlural[stat.type]}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="banner">
          <img src={category.image} alt="" />
          <div className="banner__content">
            <h1>{topic ? topic.name : category.name}</h1>
            <p>{topic?.description ?? category.description}</p>
          </div>
        </section>
      )}

      <div data-reveal="fade">
      <Breadcrumb
        items={[
          { label: 'الرئيسية', to: '/' },
          { label: category.name, to: categoryPath(category) },
          ...(topic ? [{ label: topic.name }] : []),
        ]}
      />

      {topics.length > 0 ? (
        <nav className="video-filters" aria-label="موضوعات القسم">
          <Link className={topic ? 'video-filters__chip' : 'video-filters__chip is-active'} to={categoryPath(category)} aria-current={topic ? undefined : 'page'}>
            الكل
          </Link>
          {topics.map((entry) => {
            const current = entry.id === topic?.id
            return (
              <Link
                key={entry.id}
                className={current ? 'video-filters__chip is-active' : 'video-filters__chip'}
                to={topicPath(category, entry)}
                aria-current={current ? 'page' : undefined}
              >
                {entry.name}
              </Link>
            )
          })}
        </nav>
      ) : null}

      {types.length > 1 ? (
        <div className="video-filters" role="toolbar" aria-label="نوع المحتوى">
          <button
            className={activeType ? 'video-filters__chip' : 'video-filters__chip is-active'}
            type="button"
            aria-pressed={!activeType}
            onClick={() => chooseType()}
          >
            الكل
          </button>
          {types.map((type) => (
            <button
              key={type}
              className={activeType === type ? 'video-filters__chip is-active' : 'video-filters__chip'}
              type="button"
              aria-pressed={activeType === type}
              onClick={() => chooseType(type)}
            >
              {typePlural[type]}
            </button>
          ))}
        </div>
      ) : null}

      {items.length === 0 && category.emptyMessage && gallery.length === 0 ? (
        <p className="empty">{category.emptyMessage}</p>
      ) : (
        <ContentListing items={items} idPrefix={`category-${category.id}`} hideCategory />
      )}
      {!activeType || activeType === 'infographic' ? (
        <InfographicGallery items={gallery} id={`category-${category.id}-gallery`} />
      ) : null}
      </div>
    </div>
  )
}
