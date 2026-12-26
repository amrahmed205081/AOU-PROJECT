import { ZoomIn } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import '../../styles/articles.css'
import { ImageViewer } from './ImageViewer.tsx'

interface ExpandableImageProps {
  src: string
  thumbnail?: string
  alt: string
  width: number
  height: number
  caption?: string
  eager?: boolean
}

export function ExpandableImage({ src, thumbnail, alt, width, height, caption, eager = false }: ExpandableImageProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const initialPath = useRef(pathname)

  useEffect(() => {
    if (initialPath.current !== pathname) {
      initialPath.current = pathname
      setOpen(false)
    }
  }, [pathname])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="expandable-image"
        aria-label={`عرض الصورة كاملة: ${caption ?? alt}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <img
          src={thumbnail ?? src}
          alt={alt}
          width={width}
          height={height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={{ aspectRatio: `${width} / ${height}` }}
        />
        <span className="expandable-image__hint" aria-hidden="true"><ZoomIn size={18} /></span>
      </button>
      {open ? (
        <ImageViewer
          src={src}
          alt={alt}
          width={width}
          height={height}
          caption={caption}
          onClose={() => setOpen(false)}
          returnFocus={triggerRef}
        />
      ) : null}
    </>
  )
}
