import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, FileText, Pause, Play } from 'lucide-react'
import { type FocusEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { itemPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { ContentItem, ContentType, InfographicContent, VideoContent } from '../../types/content.ts'
import { ImageViewer } from '../content/ImageViewer.tsx'
import { typeAction, typeLabel } from '../content/labels.ts'

const rotateMs = 6500
const swipeDistance = 48
const numbers = new Intl.NumberFormat('ar-EG')

const typeIcon: Record<ContentType, ReactNode> = {
  article: <FileText size={14} aria-hidden="true" />,
  video: <Play size={14} aria-hidden="true" />,
  infographic: <BarChart3 size={14} aria-hidden="true" />,
}

interface HeroSliderProps {
  items: ContentItem[]
  onOpenVideo: (item: VideoContent) => void
  /** Hold the rotation while something the carousel opened (e.g. the video lightbox) is showing. */
  suspended?: boolean
}

function excerptOf(item: ContentItem) {
  return item.type === 'infographic' ? item.summary || item.textAlternative : item.summary
}

export function HeroSlider({ items, onOpenVideo, suspended = false }: HeroSliderProps) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [stopped, setStopped] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [viewing, setViewing] = useState<InfographicContent | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const touchStart = useRef<number | null>(null)
  const count = items.length
  const paused = hovered || focused || stopped || suspended || viewing !== null

  useEffect(() => {
    if (paused || count < 2) return
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % count), rotateMs)
    return () => window.clearTimeout(timer)
  }, [paused, count, index])

  if (count === 0) return null

  function go(next: number) {
    setIndex((next + count) % count)
  }

  function onFocus(event: FocusEvent<HTMLElement>) {
    if (event.target.matches(':focus-visible')) setFocused(true)
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  function slideAction(item: ContentItem, children: ReactNode) {
    const label = `${typeAction[item.type]}: ${item.title}`
    if (item.type === 'article') {
      return (
        <Link className="carousel__link" to={itemPath(item)} aria-label={label}>
          {children}
        </Link>
      )
    }
    return (
      <button
        className="carousel__link"
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={(event) => {
          if (item.type === 'video') {
            onOpenVideo(item)
          } else {
            opener.current = event.currentTarget
            setViewing(item)
          }
        }}
      >
        {children}
      </button>
    )
  }

  return (
    <section
      className="carousel"
      aria-roledescription="عرض متتابع"
      aria-label="مختارات من المحتوى"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setHovered(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current
        const end = event.changedTouches[0]?.clientX
        touchStart.current = null
        if (start === null || end === undefined || Math.abs(end - start) < swipeDistance) return
        go(end > start ? index + 1 : index - 1)
      }}
    >
      <div className="carousel__viewport" aria-live={paused ? 'polite' : 'off'}>
        {items.map((item, slideIndex) => {
          const active = slideIndex === index
          const category = getCategoryById(item.categoryId)
          const contain = item.type === 'infographic' || item.cover.fit === 'contain'
          const image = item.type === 'infographic' ? item.image : { width: 1600, height: 900 }
          return (
            <div
              key={item.id}
              className={active ? 'carousel__slide is-active' : 'carousel__slide'}
              data-type={item.type}
              role="group"
              aria-roledescription="شريحة"
              aria-label={`${numbers.format(slideIndex + 1)} من ${numbers.format(count)}`}
              aria-hidden={!active}
              inert={!active}
            >
              {slideAction(
                item,
                <>
                  <span className={contain ? 'carousel__media carousel__media--contain' : 'carousel__media'}>
                    <img
                      src={item.cover.src}
                      alt={item.cover.alt}
                      width={image.width}
                      height={image.height}
                      loading={slideIndex === 0 ? 'eager' : 'lazy'}
                      fetchPriority={slideIndex === 0 ? 'high' : 'low'}
                      decoding="async"
                      style={item.cover.focus ? { objectPosition: item.cover.focus } : undefined}
                    />
                    {item.type === 'video' ? (
                      <span className="carousel__play" aria-hidden="true">
                        <Play size={26} />
                      </span>
                    ) : null}
                    <span className="carousel__type">
                      {typeIcon[item.type]}
                      {typeLabel[item.type]}
                      {item.type === 'video' && item.duration ? <small>{item.duration}</small> : null}
                    </span>
                  </span>
                  <span className="carousel__body">
                    {category ? <span className="carousel__kicker">{category.name}</span> : null}
                    <span className="carousel__title">{item.title}</span>
                    <span className="carousel__excerpt">{excerptOf(item)}</span>
                    <span className="carousel__more">
                      {typeAction[item.type]}
                      <ArrowLeft size={16} aria-hidden="true" />
                    </span>
                  </span>
                </>,
              )}
            </div>
          )
        })}
      </div>

      {count > 1 ? (
        <>
          <div className="carousel__arrows">
            <button className="carousel__arrow" type="button" onClick={() => go(index - 1)} aria-label="الشريحة السابقة">
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <button className="carousel__arrow" type="button" onClick={() => go(index + 1)} aria-label="الشريحة التالية">
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="carousel__bar">
            <div className="carousel__dots">
              {items.map((item, slideIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className={slideIndex === index ? 'is-active' : undefined}
                  aria-label={`الشريحة ${numbers.format(slideIndex + 1)}: ${item.title}`}
                  aria-current={slideIndex === index ? 'true' : undefined}
                  onClick={() => setIndex(slideIndex)}
                />
              ))}
            </div>
            <span className="carousel__count" aria-hidden="true">
              {numbers.format(index + 1)} / {numbers.format(count)}
            </span>
            <button
              className="carousel__toggle"
              type="button"
              onClick={() => setStopped((value) => !value)}
              aria-label={stopped ? 'تشغيل العرض التلقائي' : 'إيقاف العرض التلقائي'}
            >
              {stopped ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          </div>
        </>
      ) : null}

      {viewing ? (
        <ImageViewer
          src={viewing.image.src}
          alt={viewing.cover.alt}
          width={viewing.image.width}
          height={viewing.image.height}
          caption={viewing.title}
          onClose={() => setViewing(null)}
          returnFocus={opener}
        />
      ) : null}
    </section>
  )
}
