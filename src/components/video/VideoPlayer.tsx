import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { mimeFromVideoUrl } from '../../utils/videoSource.ts'

interface VideoPlayerProps {
  title: string
  poster: string
  posterAlt: string
  posterFocus?: string
  /** Hosted playback URL from Cloudflare R2 (or null for preview-only). */
  source: string | null
  active?: boolean
}

type PlayerStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * Reusable HTML5 video shell.
 * Mounts a real <video> only when `source` is provided, and only while open.
 */
export function VideoPlayer({
  title,
  poster,
  posterAlt,
  posterFocus,
  source,
  active = true,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const { pathname } = useLocation()
  const [status, setStatus] = useState<PlayerStatus>('idle')
  const [errorText, setErrorText] = useState('')
  // Only hint broadly supported MIME types. Omitting type for .mov lets Safari try
  // the file; a strict video/quicktime hint can make Chromium skip the source entirely.
  const mime = source ? mimeFromVideoUrl(source) : undefined
  const sourceType = mime && mime !== 'video/quicktime' ? mime : undefined

  useEffect(() => {
    setStatus(source ? 'loading' : 'idle')
    setErrorText('')
  }, [source])

  useEffect(() => {
    const node = videoRef.current
    if (!node || !source) return undefined

    function onLoadStart() {
      setStatus('loading')
    }

    function onCanPlay() {
      setStatus('ready')
    }

    function onPlaying() {
      setStatus('ready')
    }

    function onError() {
      setStatus('error')
      setErrorText(
        'تعذّر تشغيل هذا المقطع في المتصفح الحالي. يُفضَّل رفع نسخة MP4 بجودة ويب (H.264).',
      )
    }

    node.addEventListener('loadstart', onLoadStart)
    node.addEventListener('canplay', onCanPlay)
    node.addEventListener('playing', onPlaying)
    node.addEventListener('error', onError)

    // canplay may have fired before these listeners were attached.
    if (node.error) onError()
    else if (node.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) setStatus('ready')

    if (!active) node.pause()

    // The <video> and its <source> are owned by React; only detach and pause here.
    return () => {
      node.removeEventListener('loadstart', onLoadStart)
      node.removeEventListener('canplay', onCanPlay)
      node.removeEventListener('playing', onPlaying)
      node.removeEventListener('error', onError)
      node.pause()
    }
  }, [active, pathname, source])

  if (!source) {
    return (
      <div className="video-player video-player--preview" role="group" aria-label={title}>
        <img
          className="video-player__poster"
          src={poster}
          alt={posterAlt}
          style={posterFocus ? { objectPosition: posterFocus } : undefined}
        />
        <div className="video-player__veil" aria-hidden="true" />
        <div className="video-player__message">
          <strong>المقطع قيد الإعداد</strong>
          <p>سيُعرض التشغيل هنا داخل الموقع عند اعتماد المقاطع التحريرية.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="video-player" role="group" aria-label={title}>
      <video
        ref={videoRef}
        key={source}
        controls
        controlsList="nodownload"
        playsInline
        preload="metadata"
        poster={poster}
        title={title}
        onContextMenu={(event) => event.preventDefault()}
      >
        {sourceType ? <source src={source} type={sourceType} /> : <source src={source} />}
        متصفحك لا يدعم تشغيل الفيديو المضمّن.
      </video>

      {status === 'loading' ? (
        <div className="video-player__status" role="status">
          جارٍ تجهيز المقطع…
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="video-player__status video-player__status--error" role="alert">
          <strong>تعذّر التشغيل</strong>
          <p>{errorText}</p>
        </div>
      ) : null}
    </div>
  )
}
