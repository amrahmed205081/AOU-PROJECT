import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { categoryPath } from '../../content/routes.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { VideoItem } from '../../types/content.ts'
import { VideoPlayer } from './VideoPlayer.tsx'

interface VideoLightboxProps {
  video: VideoItem
  onClose: () => void
}

export function VideoLightbox({ video, onClose }: VideoLightboxProps) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const pathRef = useRef('')
  const { pathname } = useLocation()
  const category = getCategoryById(video.categoryId)

  useEffect(() => {
    if (!pathRef.current) {
      pathRef.current = pathname
      return
    }
    if (pathRef.current !== pathname) {
      pathRef.current = pathname
      onClose()
    }
  }, [pathname, onClose])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return createPortal(
    <div
      className="video-lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="video-lightbox__panel">
        <div className="video-lightbox__head">
          <div>
            <h2 id={titleId}>{video.title}</h2>
            <div className="video-lightbox__meta">
              {category ? (
                <Link className="badge" to={categoryPath(category)} onClick={onClose}>
                  {category.name}
                </Link>
              ) : null}
              {video.duration ? <span>المدة: {video.duration}</span> : null}
              <span>{video.source ? 'مشاهدة داخل الموقع' : 'قريباً داخل المعرض'}</span>
            </div>
          </div>
          <button
            ref={closeRef}
            className="video-lightbox__close"
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة العرض"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="video-lightbox__body">
          <VideoPlayer
            title={video.title}
            poster={video.poster}
            posterAlt={video.posterAlt}
            posterFocus={video.posterFocus}
            source={video.source}
            active
          />
          <p className="video-lightbox__excerpt">{video.excerpt}</p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
