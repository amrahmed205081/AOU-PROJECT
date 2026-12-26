import { X, ZoomIn, ZoomOut } from 'lucide-react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '../../styles/articles.css'

interface ImageViewerProps {
  src: string
  alt: string
  width: number
  height: number
  caption?: string
  onClose: () => void
  /** Element that regains focus when the viewer closes. */
  returnFocus?: RefObject<HTMLElement | null>
}

export function ImageViewer({ src, alt, width, height, caption, onClose, returnFocus }: ImageViewerProps) {
  const [zoomed, setZoomed] = useState(false)
  const [zoomWidth, setZoomWidth] = useState(width)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const trigger = returnFocus?.current
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.showModal()
    return () => {
      dialog?.close()
      document.body.style.overflow = previous
      trigger?.focus({ preventScroll: true })
    }
  }, [returnFocus])

  return createPortal(
    <dialog
      ref={dialogRef}
      className="image-viewer"
      dir="rtl"
      aria-label={caption ?? alt}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="image-viewer__panel">
        <div className="image-viewer__head">
          <p>{caption ?? alt}</p>
          <div className="image-viewer__actions">
            <button
              type="button"
              aria-label={zoomed ? 'عرض الصورة بحجم الشاشة' : 'تكبير الصورة'}
              aria-pressed={zoomed}
              onClick={() => {
                if (!zoomed) {
                  const current = dialogRef.current?.querySelector('img')?.getBoundingClientRect().width ?? width
                  setZoomWidth(Math.round(Math.max(width, current * 1.75)))
                }
                setZoomed((value) => !value)
              }}
            >
              {zoomed ? <ZoomOut size={20} aria-hidden="true" /> : <ZoomIn size={20} aria-hidden="true" />}
            </button>
            <button type="button" aria-label="إغلاق الصورة" onClick={onClose} autoFocus>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={zoomed ? 'image-viewer__body is-zoomed' : 'image-viewer__body'}>
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            style={zoomed ? { width: `${zoomWidth}px`, maxWidth: 'none' } : undefined}
          />
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
