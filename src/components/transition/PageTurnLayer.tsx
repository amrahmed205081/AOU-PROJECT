import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  FADE_MS,
  SAFETY_MS,
  TURN_MOBILE_MS,
  TURN_MS,
} from './book/arabicBookConfig.ts'
import {
  deactivateArabicBook,
  ensureArabicBook,
  getArabicBookStatus,
  hideArabicBookHost,
  isArabicBookHardBlocked,
  mountArabicBookHost,
  parkArabicBook,
  preloadArabicBookPages,
  waitForBookFramebuffer,
  warmArabicBook,
} from './book/arabicBookController.ts'
import { pageTurnDiag } from './book/pageTurnDiag.ts'
import './page-turn.css'

export type PageTurnDirection = 'forward' | 'back'

export type PageTurnState = {
  mode: 'turn' | 'fade'
  /** Present only for reduced-motion fade snapshots. */
  node?: HTMLElement
  scrollY?: number
  direction: PageTurnDirection
  mobile: boolean
  at: number
}

interface PageTurnLayerProps {
  state: PageTurnState
  onDone: () => void
}

function prepareClone(node: HTMLElement) {
  node.querySelectorAll('[id]').forEach((el) => {
    el.setAttribute('data-turn-id', el.id)
    el.removeAttribute('id')
  })
  node.querySelectorAll('a, button, input, textarea, select, video, audio').forEach((el) => {
    el.setAttribute('tabindex', '-1')
    if (el instanceof HTMLAnchorElement) el.removeAttribute('href')
    if (el instanceof HTMLVideoElement || el instanceof HTMLAudioElement) {
      el.removeAttribute('src')
      el.querySelectorAll('source').forEach((source) => source.remove())
      try {
        el.load()
      } catch {
        /* ignore */
      }
    }
  })
  node.setAttribute('aria-hidden', 'true')
}

preloadArabicBookPages()
if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    if (isArabicBookHardBlocked()) {
      pageTurnDiag('layer-warm-skip', {
        reason: 'hard-blocked',
        status: getArabicBookStatus(),
      })
      return
    }
    void warmArabicBook(window.matchMedia('(max-width: 820px)').matches)
  }, 0)
}

export function PageTurnLayer({ state, onDone }: PageTurnLayerProps) {
  const frontRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const finished = useRef(false)

  useEffect(() => {
    finished.current = false
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    pageTurnDiag('layer-effect-start', {
      mode: state.mode,
      direction: state.direction,
      mobile: state.mobile,
      status: getArabicBookStatus(),
    })

    const finish = (reason = 'done') => {
      if (finished.current) return
      finished.current = true
      document.body.style.overflow = previousOverflow
      parkArabicBook()
      hideArabicBookHost(state.mobile)
      pageTurnDiag('layer-finish', { reason, status: getArabicBookStatus() })
      onDone()
    }

    const safety = window.setTimeout(() => finish('safety-timeout'), SAFETY_MS)

    if (state.mode === 'fade') {
      pageTurnDiag('layer-fade-path', {
        hasNode: !!state.node,
        status: getArabicBookStatus(),
      })
      const front = frontRef.current
      const snapshot = state.node
      if (!front || !snapshot) {
        window.clearTimeout(safety)
        finish('fade-missing-snapshot')
        return undefined
      }

      prepareClone(snapshot)
      const offset = document.createElement('div')
      offset.className = 'page-turn__scroll-offset'
      offset.style.transform = `translateY(-${state.scrollY ?? 0}px)`
      offset.appendChild(snapshot)
      front.appendChild(offset)

      const timer = window.setTimeout(() => finish('fade-complete'), FADE_MS)
      return () => {
        window.clearTimeout(timer)
        window.clearTimeout(safety)
        document.body.style.overflow = previousOverflow
        offset.remove()
      }
    }

    if (isArabicBookHardBlocked()) {
      pageTurnDiag('layer-fallback-decision', {
        mode: 'fade',
        reason: 'hard-blocked-before-turn',
        status: getArabicBookStatus(),
      })
      const timer = window.setTimeout(() => finish('blocked-fade'), FADE_MS)
      return () => {
        window.clearTimeout(timer)
        window.clearTimeout(safety)
        document.body.style.overflow = previousOverflow
      }
    }

    mountArabicBookHost(state.mobile)

    let cancelled = false
    const duration = state.mobile ? TURN_MOBILE_MS : TURN_MS
    let turnTimer = 0

    void (async () => {
      try {
        pageTurnDiag('layer-await-warm', { status: getArabicBookStatus() })
        const warmed = await warmArabicBook(state.mobile)
        const book = warmed ?? (await ensureArabicBook(state.mobile))
        if (cancelled || finished.current) return

        if (!book) {
          const status = getArabicBookStatus()
          const reason = status.webglBlocked
            ? `no-book-hard-blocked:${status.webglBlockReason ?? 'unknown'}`
            : 'no-book-after-warm'
          pageTurnDiag('layer-fallback-decision', {
            mode: 'fade',
            reason,
            status,
          })
          hideArabicBookHost(state.mobile)
          turnTimer = window.setTimeout(() => finish(reason), FADE_MS)
          return
        }

        if (book.isContextLost()) {
          pageTurnDiag('layer-fallback-decision', {
            mode: 'fade',
            reason: 'context-lost-before-turn',
            status: getArabicBookStatus(),
          })
          hideArabicBookHost(state.mobile)
          turnTimer = window.setTimeout(() => finish('context-lost-fade'), FADE_MS)
          return
        }

        // Reveal at full size, force drawing-buffer resize off the parked 64×64.
        mountArabicBookHost(state.mobile)
        book.setActive(true)
        parkArabicBook()
        book.resizeNow()
        book.renderNow()
        pageTurnDiag('layer-before-wait-fb', {
          drawing: book.getDrawingBufferSize(),
          direction: state.direction,
        })

        const fbOk = await waitForBookFramebuffer(1400)
        if (cancelled || finished.current) return

        if (!fbOk || book.isContextLost()) {
          pageTurnDiag('layer-fallback-decision', {
            mode: 'fade',
            reason: 'fb-failed',
            fbOk,
            lost: book.isContextLost(),
            drawing: book.getDrawingBufferSize(),
          })
          hideArabicBookHost(state.mobile)
          turnTimer = window.setTimeout(() => finish('fb-failed-fade'), FADE_MS)
          return
        }

        pageTurnDiag('layer-flip-start', { direction: state.direction })
        if (state.direction === 'forward') book.next()
        else book.prev()
        pageTurnDiag('layer-flip-called', {
          sheet: book.sheet,
          active: book.active,
          drawing: book.getDrawingBufferSize(),
        })

        turnTimer = window.setTimeout(() => finish('turn-complete'), duration)
      } catch (error) {
        console.warn('[page-turn] Arabic book failed; finishing transition', error)
        pageTurnDiag('layer-fallback-decision', {
          mode: 'fade',
          reason: 'throw',
          error: String(error),
        })
        hideArabicBookHost(state.mobile)
        finish('throw')
      }
    })()

    return () => {
      cancelled = true
      window.clearTimeout(turnTimer)
      window.clearTimeout(safety)
      document.body.style.overflow = previousOverflow
      // Do NOT park to 64×64 here. React Strict Mode remounts the effect immediately;
      // parking mid-await left the drawing buffer at 64×64 under the burgundy overlay
      // so the book never became visible. finish() parks when the turn truly ends.
      deactivateArabicBook()
      pageTurnDiag('layer-cleanup-no-park')
    }
  }, [state, onDone])

  const blockedTurn = state.mode === 'turn' && isArabicBookHardBlocked()

  const overlay = (
    <div
      className={`page-turn page-turn--${state.mode}${state.mobile ? ' is-mobile' : ''}${blockedTurn ? ' page-turn--fade' : ''}`}
      data-direction={state.direction}
      role="status"
      aria-live="polite"
      aria-label="جاري تقليب صفحات المعرفة"
    >
      {state.mode === 'fade' ? (
        <div className="page-turn__fade">
          <div className="page-turn__fade-front" ref={frontRef} />
        </div>
      ) : blockedTurn ? (
        <div className="page-turn__fade" aria-hidden="true" />
      ) : (
        <div className="page-turn__stage" ref={stageRef}>
          <div className="page-turn__book-glow" aria-hidden="true" />
        </div>
      )}
      <p className="page-turn__status">جاري تقليب صفحات المعرفة...</p>
    </div>
  )

  return createPortal(overlay, document.body)
}
