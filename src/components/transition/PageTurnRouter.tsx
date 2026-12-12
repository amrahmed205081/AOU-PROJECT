import { lazy, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { SiteLayout } from '../layout/SiteLayout.tsx'
import {
  getArabicBookStatus,
  isArabicBookHardBlocked,
  isWebGLAvailable,
  preloadArabicBookPages,
  warmArabicBook,
} from './book/arabicBookController.ts'
import { pageTurnDiag } from './book/pageTurnDiag.ts'
import { DisplayLocationProvider } from './displayLocation.tsx'
import { PageTurnLayer, type PageTurnDirection, type PageTurnState } from './PageTurnLayer.tsx'
import './page-turn.css'

const HomePage = lazy(() => import('../../pages/HomePage.tsx').then((module) => ({ default: module.HomePage })))
const CategoryPage = lazy(() => import('../../pages/CategoryPage.tsx').then((module) => ({ default: module.CategoryPage })))
const ArticlePage = lazy(() => import('../../pages/ArticlePage.tsx').then((module) => ({ default: module.ArticlePage })))
const AboutPage = lazy(() => import('../../pages/AboutPage.tsx').then((module) => ({ default: module.AboutPage })))
const ContactPage = lazy(() => import('../../pages/ContactPage.tsx').then((module) => ({ default: module.ContactPage })))
const ContributePage = lazy(() =>
  import('../../pages/ContributePage.tsx').then((module) => ({ default: module.ContributePage })),
)
const SearchPage = lazy(() => import('../../pages/SearchPage.tsx').then((module) => ({ default: module.SearchPage })))
const VideosPage = lazy(() => import('../../pages/VideosPage.tsx').then((module) => ({ default: module.VideosPage })))
const NotFoundPage = lazy(() => import('../../pages/NotFoundPage.tsx').then((module) => ({ default: module.NotFoundPage })))

function isMobileDevice() {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return true
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true
  if (window.matchMedia('(pointer: coarse)').matches) return true
  return window.matchMedia('(max-width: 820px)').matches
}

function historyIndex() {
  const idx = window.history.state?.idx
  return typeof idx === 'number' ? idx : 0
}

if (typeof window !== 'undefined') {
  const warm = () => {
    if (isArabicBookHardBlocked()) {
      pageTurnDiag('router-warm-skip', {
        reason: 'hard-blocked',
        status: getArabicBookStatus(),
      })
      return
    }
    preloadArabicBookPages()
    void warmArabicBook(isMobileDevice())
  }
  window.requestIdleCallback?.(warm, { timeout: 1800 })
  window.setTimeout(warm, 900)
}

export function PageTurnRouter() {
  const location = useLocation()
  const [displayLocation, setDisplayLocation] = useState(location)
  const [turn, setTurn] = useState<PageTurnState | null>(null)
  const shellRef = useRef<HTMLDivElement | null>(null)
  const busyRef = useRef(false)
  const lastIdxRef = useRef(historyIndex())

  const finishTurn = useCallback(() => {
    setTurn(null)
    busyRef.current = false
  }, [])

  useLayoutEffect(() => {
    if (location.key === displayLocation.key) return

    const skipTo = () => {
      lastIdxRef.current = historyIndex()
      setTurn(null)
      busyRef.current = false
      setDisplayLocation(location)
    }

    if (busyRef.current) {
      skipTo()
      return
    }

    const shell = shellRef.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = isMobileDevice()
    const nextIdx = historyIndex()
    const direction: PageTurnDirection = nextIdx < lastIdxRef.current ? 'back' : 'forward'
    lastIdxRef.current = nextIdx

    // Direct loads / first paint: location already equals displayLocation via initial state.
    // External links never go through the router, so they never hit this effect mid-session
    // unless they are same-origin SPA navigations.

    if (!shell) {
      setDisplayLocation(location)
      return
    }

    // Reduced motion → intentional fade (a11y). Hard WebGL block → fade with reason.
    // Soft probe failures must NOT force fade here: Layer awaits warm/ensure and
    // records the exact fallback reason if the renderer still cannot start.
    const hardBlocked = isArabicBookHardBlocked()
    const webglOk = isWebGLAvailable()
    const status = getArabicBookStatus()

    if (reduce) {
      pageTurnDiag('router-mode-decision', {
        mode: 'fade',
        reason: 'reduced-motion',
        webglOk,
        status,
      })
      busyRef.current = true
      const clone = shell.cloneNode(true) as HTMLElement
      setTurn({
        mode: 'fade',
        node: clone,
        scrollY: window.scrollY,
        direction,
        mobile,
        at: performance.now(),
      })
      setDisplayLocation(location)
      return
    }

    if (hardBlocked) {
      pageTurnDiag('router-mode-decision', {
        mode: 'fade',
        reason: 'hard-blocked',
        blockReason: status.webglBlockReason,
        webglOk,
        status,
      })
      busyRef.current = true
      const clone = shell.cloneNode(true) as HTMLElement
      setTurn({
        mode: 'fade',
        node: clone,
        scrollY: window.scrollY,
        direction,
        mobile,
        at: performance.now(),
      })
      setDisplayLocation(location)
      return
    }

    pageTurnDiag('router-mode-decision', {
      mode: 'turn',
      reason: webglOk ? 'eligible' : 'eligible-soft-webgl-retry',
      webglOk,
      status,
    })
    busyRef.current = true
    setTurn({
      mode: 'turn',
      direction,
      mobile,
      at: performance.now(),
    })
    setDisplayLocation(location)
  }, [location, displayLocation.key])

  return (
    <DisplayLocationProvider value={displayLocation}>
      {turn ? <PageTurnLayer state={turn} onDone={finishTurn} /> : null}
      <div
        ref={shellRef}
        className={turn ? 'page-shell is-under-turn' : 'page-shell'}
        aria-busy={turn ? true : undefined}
      >
        <Routes location={displayLocation}>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="category/:slug" element={<CategoryPage />} />
            <Route path="category/:slug/:topicSlug" element={<CategoryPage />} />
            <Route path="article/:slug" element={<ArticlePage />} />
            <Route path="videos" element={<VideosPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="contribute" element={<ContributePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </div>
    </DisplayLocationProvider>
  )
}
