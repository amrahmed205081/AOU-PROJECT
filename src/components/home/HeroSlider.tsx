import { ArrowLeft, ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getCategoryById } from '../../data/categories.ts'
import type { ContentItem } from '../../types/content.ts'
import { ItemAction } from '../content/ItemAction.tsx'
import { typeAction } from '../content/labels.ts'

interface HeroSliderProps {
  items: ContentItem[]
  onOpenVideo: (item: ContentItem) => void
}

export function HeroSlider({ items, onOpenVideo }: HeroSliderProps) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = items.length

  useEffect(() => {
    if (paused || count < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [paused, count])

  if (count === 0) return null

  function go(next: number) {
    setIndex((next + count) % count)
  }

  return (
    <section
      className="hero"
      aria-roledescription="شريط"
      aria-label="المحتوى البارز"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {items.map((item, slideIndex) => {
        const category = getCategoryById(item.categoryId)
        const active = slideIndex === index
        return (
          <article className={`hero__slide${active ? ' is-active' : ''}`} key={item.id} aria-hidden={!active}>
            <img
              src={item.cover.src}
              alt=""
              loading={slideIndex === 0 ? 'eager' : 'lazy'}
              fetchPriority={slideIndex === 0 ? 'high' : 'low'}
              style={item.cover.focus ? { objectPosition: item.cover.focus } : undefined}
            />
            <div className="hero__content">
              {category ? <span className="kicker">{category.name}</span> : null}
              <h2>{item.title}</h2>
              <p>{item.summary}</p>
              <ItemAction item={item} onOpenVideo={onOpenVideo} className="btn"
                label={`${typeAction[item.type]}: ${item.title}`}
                tabIndex={active ? 0 : -1}
              >
                {typeAction[item.type]}
                {item.type === 'video' ? <Play size={16} aria-hidden="true" /> : <ArrowLeft size={16} aria-hidden="true" />}
              </ItemAction>
            </div>
          </article>
        )
      })}
      {count > 1 ? (
        <>
          <button className="hero__arrow hero__arrow--prev" type="button" onClick={() => go(index - 1)} aria-label="السابق">
            <ChevronRight size={20} />
          </button>
          <button className="hero__arrow hero__arrow--next" type="button" onClick={() => go(index + 1)} aria-label="التالي">
            <ChevronLeft size={20} />
          </button>
          <div className="hero__dots">
            {items.map((item, slideIndex) => (
              <button
                key={item.id}
                type="button"
                className={slideIndex === index ? 'is-active' : undefined}
                aria-label={`الشريحة ${slideIndex + 1}`}
                aria-current={slideIndex === index ? 'true' : undefined}
                onClick={() => setIndex(slideIndex)}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
