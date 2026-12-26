import {
  ARABIC_BOOK_GPU,
  ARABIC_BOOK_PAGE_COLOR,
  ARABIC_BOOK_PAGES,
  ARABIC_BOOK_START_SHEET,
  createArabicBookConfig,
} from './arabicBookConfig.ts'
import { pageTurnDiag } from './pageTurnDiag.ts'

type BookEngine = {
  next: () => void
  prev: () => void
  setSheet: (n: number) => void
  setActive: (on: boolean) => void
  resizeNow: () => void
  renderNow: () => void
  getDrawingBufferSize: () => {
    width: number
    height: number
    clientWidth: number
    clientHeight: number
  }
  isContextLost: () => boolean
  destroy: () => void
  sheet: number
  sheetCount: number
  active: boolean
}

let hostEl: HTMLDivElement | null = null
let engine: BookEngine | null = null
let builtForMobile: boolean | null = null
let readyPromise: Promise<void> | null = null
let resolveReady: (() => void) | null = null
let warming: Promise<BookEngine | null> | null = null
/** After hard WebGL failure, stop retrying so navigation stays usable. */
let webglBlocked = false
let webglBlockReason: string | null = null
let contextLostCount = 0
/** Cached probe — one controlled attempt; do not spam getContext (Chrome context budget). */
let webglProbeOk: boolean | null = null
let webglProbeAt = 0
let webglProbeDetail: WebGLProbeDetail | null = null
const WEBGL_PROBE_TTL_MS = 60_000
/** Three.js r163+ (installed 0.187.0) requires WebGL2 only. */
const THREE_REQUIRES_CONTEXT = 'webgl2' as const
const THREE_VERSION_FOR_PROBE = '0.187.0'

type ContextAttempt = 'created' | 'null' | 'threw' | 'skipped' | 'not-tried'

export type WebGLProbeDetail = {
  outcome:
    | 'webgl2-context-created'
    | 'webgl-context-created'
    | 'get-context-returned-null'
    | 'get-context-threw'
    | 'context-already-lost'
    | 'browser-webgl-unavailable'
  eligibleForThree: boolean
  threeRequires: typeof THREE_REQUIRES_CONTEXT
  threeVersion: string
  webgl2: ContextAttempt
  webgl: ContextAttempt
  experimentalWebgl: ContextAttempt
  creationError: string | null
  exception: string | null
  contextLost: boolean | null
  attrs: Record<string, boolean | string>
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`book page failed: ${src}`))
    img.src = src
  })
}

const pageCache = new Map<string, Promise<HTMLImageElement>>()
const pageCanvasCache = new Map<string, HTMLCanvasElement>()

function cachedPage(src: string) {
  let hit = pageCache.get(src)
  if (!hit) {
    hit = loadImage(src)
    pageCache.set(src, hit)
  }
  return hit
}

function pageCanvasKey(src: string, width: number, height: number) {
  return `${src}|${width}x${height}`
}

async function rasterPage(src: string, width: number, height: number) {
  const key = pageCanvasKey(src, width, height)
  const existing = pageCanvasCache.get(key)
  if (existing) return existing

  const img = await cachedPage(src)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return img
  ctx.fillStyle = ARABIC_BOOK_PAGE_COLOR
  ctx.fillRect(0, 0, width, height)
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h)
  pageCanvasCache.set(key, canvas)
  return canvas
}

export function preloadArabicBookPages() {
  for (const src of ARABIC_BOOK_PAGES) void cachedPage(src)
}

function releaseProbeContext(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  try {
    const ext = gl.getExtension('WEBGL_lose_context') as { loseContext: () => void } | null
    ext?.loseContext()
  } catch {
    /* ignore */
  }
}

function tryGetContext(
  canvas: HTMLCanvasElement,
  type: 'webgl2' | 'webgl' | 'experimental-webgl',
  attrs: Record<string, boolean | string>,
): { result: ContextAttempt; gl: WebGLRenderingContext | WebGL2RenderingContext | null; exception: string | null } {
  try {
    const gl = canvas.getContext(type, attrs) as WebGLRenderingContext | WebGL2RenderingContext | null
    return { result: gl ? 'created' : 'null', gl, exception: null }
  } catch (error) {
    return {
      result: 'threw',
      gl: null,
      exception: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    }
  }
}

/**
 * One controlled WebGL probe aligned with Three.js r187 (WebGL2-only).
 * Uses a single throwaway canvas, records each getContext outcome + creationerror,
 * then releases any created context via WEBGL_lose_context.
 */
export function isWebGLAvailable(force = false) {
  if (webglBlocked) return false
  const now = performance.now()
  if (!force && webglProbeOk !== null && now - webglProbeAt < WEBGL_PROBE_TTL_MS) {
    pageTurnDiag('webgl-probe', {
      ok: webglProbeOk,
      forced: force,
      cached: true,
      blocked: webglBlocked,
      detail: webglProbeDetail,
    })
    return webglProbeOk
  }

  // Match Three.WebGLRenderer defaults used by createBook (engine.js).
  const attrs: Record<string, boolean | string> = {
    alpha: true,
    depth: true,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: false,
  }

  const detail: WebGLProbeDetail = {
    outcome: 'browser-webgl-unavailable',
    eligibleForThree: false,
    threeRequires: THREE_REQUIRES_CONTEXT,
    threeVersion: THREE_VERSION_FOR_PROBE,
    webgl2: 'not-tried',
    webgl: 'not-tried',
    experimentalWebgl: 'not-tried',
    creationError: null,
    exception: null,
    contextLost: null,
    attrs,
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1

  const onCreateError = (event: Event) => {
    const statusMessage =
      typeof (event as WebGLContextEvent).statusMessage === 'string'
        ? (event as WebGLContextEvent).statusMessage
        : 'webglcontextcreationerror'
    detail.creationError = detail.creationError
      ? `${detail.creationError} | ${statusMessage}`
      : statusMessage
  }
  canvas.addEventListener('webglcontextcreationerror', onCreateError)

  // 1) WebGL2 — required by Three.js since r163 / installed 0.187.0
  const webgl2 = tryGetContext(canvas, 'webgl2', attrs)
  detail.webgl2 = webgl2.result
  if (webgl2.exception) detail.exception = webgl2.exception

  if (webgl2.result === 'threw') {
    detail.outcome = 'get-context-threw'
    pageTurnDiag('get-context-threw', { type: 'webgl2', exception: webgl2.exception, creationError: detail.creationError })
  } else if (webgl2.gl) {
    const lost = webgl2.gl.isContextLost()
    detail.contextLost = lost
    if (lost) {
      detail.outcome = 'context-already-lost'
      pageTurnDiag('context-already-lost', { type: 'webgl2', creationError: detail.creationError })
    } else {
      detail.outcome = 'webgl2-context-created'
      detail.eligibleForThree = true
      pageTurnDiag('webgl2-context-created', {
        vendor: webgl2.gl.getParameter(webgl2.gl.VENDOR),
        renderer: webgl2.gl.getParameter(webgl2.gl.RENDERER),
      })
    }
    releaseProbeContext(webgl2.gl)
  } else {
    // webgl2 returned null — classify whether any WebGL exists (same canvas, no second canvas).
    pageTurnDiag('get-context-returned-null', {
      type: 'webgl2',
      creationError: detail.creationError,
    })

    const webgl1 = tryGetContext(canvas, 'webgl', attrs)
    detail.webgl = webgl1.result
    if (webgl1.exception && !detail.exception) detail.exception = webgl1.exception

    if (webgl1.result === 'threw') {
      detail.outcome = 'get-context-threw'
      pageTurnDiag('get-context-threw', { type: 'webgl', exception: webgl1.exception, creationError: detail.creationError })
    } else if (webgl1.gl) {
      detail.contextLost = webgl1.gl.isContextLost()
      detail.outcome = 'webgl-context-created'
      // WebGL1 is NOT enough for Three r187 — still ineligible.
      detail.eligibleForThree = false
      pageTurnDiag('webgl-context-created', {
        note: 'WebGL1 only — Three.js 0.187 requires WebGL2',
        lost: detail.contextLost,
      })
      releaseProbeContext(webgl1.gl)
    } else {
      pageTurnDiag('get-context-returned-null', {
        type: 'webgl',
        creationError: detail.creationError,
      })

      const experimental = tryGetContext(canvas, 'experimental-webgl', attrs)
      detail.experimentalWebgl = experimental.result
      if (experimental.exception && !detail.exception) detail.exception = experimental.exception

      if (experimental.gl) {
        detail.contextLost = experimental.gl.isContextLost()
        detail.outcome = 'webgl-context-created'
        detail.eligibleForThree = false
        pageTurnDiag('webgl-context-created', {
          note: 'experimental-webgl only — Three.js 0.187 requires WebGL2',
          lost: detail.contextLost,
        })
        releaseProbeContext(experimental.gl)
      } else {
        // webgl2 + webgl + experimental-webgl all failed on this canvas.
        detail.outcome = 'browser-webgl-unavailable'
        pageTurnDiag('browser-webgl-unavailable', {
          creationError: detail.creationError,
          exception: detail.exception,
          webgl2: detail.webgl2,
          webgl: detail.webgl,
          experimentalWebgl: detail.experimentalWebgl,
        })
      }
    }
  }

  canvas.removeEventListener('webglcontextcreationerror', onCreateError)

  webglProbeOk = detail.eligibleForThree
  webglProbeAt = now
  webglProbeDetail = detail
  exposeEngineForDiag()

  pageTurnDiag('webgl-probe', {
    ok: webglProbeOk,
    forced: force,
    cached: false,
    blocked: webglBlocked,
    outcome: detail.outcome,
    detail,
  })

  return webglProbeOk
}

/** Hard block only — permanent session fallback after real GPU failure. */
export function isArabicBookHardBlocked() {
  return webglBlocked
}

/**
 * True when 3D must not be attempted right now.
 * Soft unavailable (probe false, not hard-blocked) is NOT sticky.
 */
export function isArabicBookBlocked() {
  return webglBlocked || !isWebGLAvailable()
}

export type ArabicBookStatus = {
  webglBlocked: boolean
  webglBlockReason: string | null
  webglProbeOk: boolean | null
  webglProbeOutcome: WebGLProbeDetail['outcome'] | null
  webglCreationError: string | null
  hasEngine: boolean
  warming: boolean
  builtForMobile: boolean | null
  contextLostCount: number
  hostConnected: boolean
  canvasPresent: boolean
}

export function getArabicBookStatus(): ArabicBookStatus {
  const host = hostEl
  return {
    webglBlocked,
    webglBlockReason,
    webglProbeOk,
    webglProbeOutcome: webglProbeDetail?.outcome ?? null,
    webglCreationError: webglProbeDetail?.creationError ?? null,
    hasEngine: !!engine,
    warming: !!warming,
    builtForMobile,
    contextLostCount,
    hostConnected: !!host?.isConnected,
    canvasPresent: !!host?.querySelector('canvas'),
  }
}

/** Last controlled probe detail (null until first probe). */
export function getWebGLProbeDetail() {
  return webglProbeDetail
}

/** DEV-only window hooks for the diagnostics panel — never attached in production. */
function exposeEngineForDiag() {
  if (!import.meta.env.DEV) return
  const w = window as unknown as {
    __arabicBookEngine?: BookEngine | null
    __arabicBookStatus?: () => ArabicBookStatus
    __webglProbeDetail?: () => WebGLProbeDetail | null
  }
  w.__arabicBookEngine = engine
  w.__arabicBookStatus = getArabicBookStatus
  w.__webglProbeDetail = getWebGLProbeDetail
}

/** Pause the render loop without parking the host (Strict Mode cleanup-safe). */
export function deactivateArabicBook() {
  engine?.setActive(false)
}

function markWebGLBlocked(reason: string) {
  if (webglBlocked) return
  webglBlocked = true
  webglBlockReason = reason
  webglProbeOk = false
  console.warn(`[page-turn] WebGL blocked — falling back to fade transitions (${reason})`)
  pageTurnDiag('webgl-blocked', { reason })
  destroyEngine()
  hideArabicBookHost(false)
}

function ensureHost() {
  if (hostEl) return hostEl
  hostEl = document.createElement('div')
  hostEl.className = 'arabic-book-host'
  hostEl.setAttribute('aria-hidden', 'true')
  pageTurnDiag('host-created')
  return hostEl
}

function forceCanvasVisible() {
  const canvas = hostEl?.querySelector('canvas')
  if (canvas instanceof HTMLElement) {
    canvas.style.opacity = '1'
    canvas.style.transition = 'none'
  }
}

type HostMode = 'visible' | 'warm' | 'parked'

/**
 * Permanent body-mounted host.
 * - visible: full transition size, on top of overlay
 * - warm: decent size while initializing (NOT 64×64 — that left the drawing buffer stuck)
 * - parked: tiny + paused after warm completes
 */
function parkHostOnBody(mode: HostMode, mobile = false) {
  const host = ensureHost()
  if (host.parentElement !== document.body) {
    document.body.appendChild(host)
    pageTurnDiag('host-attached-body', { mode })
  }
  host.dataset.mode = mode
  host.classList.toggle('is-mobile-book', mobile)
  host.classList.toggle('is-active', mode === 'visible')

  const fullW = mobile ? '96vw' : 'min(96vw,1100px)'
  const fullH = mobile ? 'min(68vh,520px)' : 'min(78vh,760px)'

  if (mode === 'visible') {
    host.style.cssText = [
      'position:fixed',
      'inset:0',
      'margin:auto',
      `width:${fullW}`,
      `height:${fullH}`,
      'max-height:calc(100vh - 48px)',
      'z-index:520',
      'opacity:1',
      'visibility:visible',
      'pointer-events:none',
    ].join(';')
  } else if (mode === 'warm') {
    // Large enough for a real framebuffer during init; hidden from view.
    host.style.cssText = [
      'position:fixed',
      'left:0',
      'top:0',
      'width:800px',
      'height:500px',
      'z-index:-1',
      'opacity:0.01',
      'visibility:visible',
      'pointer-events:none',
    ].join(';')
  } else {
    host.style.cssText = [
      'position:fixed',
      'left:0',
      'top:0',
      'width:64px',
      'height:64px',
      'z-index:-1',
      'opacity:0.01',
      'visibility:visible',
      'pointer-events:none',
    ].join(';')
  }

  forceCanvasVisible()
  // Force layout before resize so clientWidth/Height match the new CSS.
  void host.offsetWidth
  engine?.resizeNow()
  window.dispatchEvent(new Event('resize'))
  return host
}

function destroyEngine() {
  engine?.destroy()
  engine = null
  exposeEngineForDiag()
  builtForMobile = null
  readyPromise = null
  resolveReady = null
  warming = null
  if (hostEl) hostEl.replaceChildren()
  pageTurnDiag('engine-destroyed')
}

/** Reveal host at full size, start loop, force drawing-buffer resize + one paint. */
export function mountArabicBookHost(mobile = false) {
  const host = parkHostOnBody('visible', mobile)
  if (engine) {
    engine.setActive(true)
    void host.offsetWidth
    engine.resizeNow()
    engine.renderNow()
  }
  pageTurnDiag('mount-host', {
    drawing: engine?.getDrawingBufferSize() ?? null,
    contextLost: engine?.isContextLost?.() ?? null,
    active: engine?.active ?? null,
  })
  return host
}

export function hideArabicBookHost(mobile = false) {
  engine?.setActive(false)
  const host = parkHostOnBody('parked', mobile)
  pageTurnDiag('hide-host', {
    hasEngine: !!engine,
    canvas: !!host.querySelector('canvas'),
  })
  return host
}

/**
 * Wait until the WebGL drawing buffer matches the revealed host (not the 64×64 park).
 * Returns false if the buffer never grows or the context is lost.
 */
export async function waitForBookFramebuffer(timeoutMs = 1200): Promise<boolean> {
  const start = performance.now()
  let frames = 0
  return await new Promise((resolve) => {
    const tick = () => {
      frames += 1
      if (!engine) {
        pageTurnDiag('wait-fb-no-engine')
        resolve(false)
        return
      }
      if (engine.isContextLost()) {
        pageTurnDiag('wait-fb-context-lost')
        resolve(false)
        return
      }
      engine.resizeNow()
      engine.renderNow()
      const size = engine.getDrawingBufferSize()
      const ok = size.width >= 200 && size.height >= 200 && size.clientWidth >= 200
      if (ok && frames >= 2) {
        pageTurnDiag('wait-fb-ok', { size, frames })
        resolve(true)
        return
      }
      if (performance.now() - start > timeoutMs || frames > 90) {
        pageTurnDiag('wait-fb-timeout', { size, frames })
        resolve(false)
        return
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

export async function ensureArabicBook(mobile: boolean): Promise<BookEngine | null> {
  // Loaded on demand so three.js stays out of the entry bundle; awaited first so
  // concurrent callers still run the synchronous create path one at a time.
  const { createBook } = await import('../../../lib/page-turn-book/engine.js')
  if (webglBlocked) {
    pageTurnDiag('ensure-skip', { reason: 'hard-blocked', blockReason: webglBlockReason })
    return null
  }

  if (engine && builtForMobile === mobile) {
    await readyPromise
    forceCanvasVisible()
    exposeEngineForDiag()
    pageTurnDiag('ensure-reuse', getArabicBookStatus())
    return engine
  }

  // Soft unavailable: use cached probe (do not force another getContext).
  if (!isWebGLAvailable()) {
    pageTurnDiag('ensure-skip', {
      reason: 'webgl-unavailable',
      outcome: webglProbeDetail?.outcome ?? null,
      creationError: webglProbeDetail?.creationError ?? null,
      status: getArabicBookStatus(),
    })
    return null
  }

  destroyEngine()
  // Init at warm size so the first resize()/framebuffer is not 64×64.
  parkHostOnBody('warm', mobile)
  pageTurnDiag('ensure-create-start', { mobile, status: getArabicBookStatus() })
  readyPromise = new Promise<void>((resolve) => {
    resolveReady = resolve
  })

  const pages = [...ARABIC_BOOK_PAGES]
  const branded = createArabicBookConfig(mobile)
  const host = ensureHost()

  try {
    engine = createBook(host, {
      pageCount: pages.length,
      pageColor: ARABIC_BOOK_PAGE_COLOR,
      paper: ARABIC_BOOK_GPU.paper,
      start: ARABIC_BOOK_START_SHEET,
      autoOpen: false,
      gpu: ARABIC_BOOK_GPU,
      config: {
        ...branded,
        cover: { ...branded.cover, hard: true },
      },
      renderPage: async (index: number, size: { width: number; height: number }) => {
        const src = pages[index]
        if (!src) return null
        return rasterPage(src, size.width, size.height)
      },
      onReady: () => {
        forceCanvasVisible()
        pageTurnDiag('engine-ready', { drawing: engine?.getDrawingBufferSize() ?? null })
        resolveReady?.()
      },
    }) as BookEngine
    pageTurnDiag('renderer-create-ok', {
      canvas: !!host.querySelector('canvas'),
      drawing: engine.getDrawingBufferSize(),
    })
  } catch (error) {
    console.warn('[page-turn] createBook failed', error)
    pageTurnDiag('renderer-create-fail', { error: String(error) })
    pageTurnDiag('createBook-threw', { error: String(error) })
    markWebGLBlocked('createBook threw')
    resolveReady?.()
    return null
  }

  exposeEngineForDiag()
  // Active during warm so textures can upload / first frames can paint.
  engine.setActive(true)
  engine.resizeNow()

  const canvas = host.querySelector('canvas')
  pageTurnDiag('canvas-attached', {
    present: !!canvas,
    width: canvas instanceof HTMLCanvasElement ? canvas.width : null,
    height: canvas instanceof HTMLCanvasElement ? canvas.height : null,
  })

  canvas?.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    contextLostCount += 1
    console.warn(`[page-turn] WebGL context lost (#${contextLostCount})`)
    pageTurnDiag('context-lost', { count: contextLostCount })
    engine?.setActive(false)
    if (contextLostCount >= 2) {
      markWebGLBlocked(`context lost ${contextLostCount} times`)
    }
  })
  canvas?.addEventListener(
    'webglcontextrestored',
    () => {
      if (webglBlocked) return
      console.warn('[page-turn] WebGL context restored — rebuilding once')
      pageTurnDiag('context-restored')
      const mode = builtForMobile ?? mobile
      destroyEngine()
      warming = null
      void warmArabicBook(mode)
    },
    { once: true },
  )

  builtForMobile = mobile
  window.setTimeout(() => {
    forceCanvasVisible()
    resolveReady?.()
  }, 2000)
  await readyPromise

  if (engine?.isContextLost()) {
    markWebGLBlocked('context lost after ready')
    return null
  }

  // Park small + pause after successful warm.
  engine.setActive(false)
  parkHostOnBody('parked', mobile)
  forceCanvasVisible()
  pageTurnDiag('ensure-create-done', { drawing: engine.getDrawingBufferSize() })
  exposeEngineForDiag()
  return engine
}

export function warmArabicBook(mobile = false) {
  if (webglBlocked) {
    pageTurnDiag('warm-skip', { reason: 'hard-blocked', blockReason: webglBlockReason })
    return Promise.resolve(null)
  }
  if (warming) {
    pageTurnDiag('warm-reuse-inflight')
    return warming
  }
  if (engine && builtForMobile === mobile) {
    pageTurnDiag('warm-already-ready', getArabicBookStatus())
    return Promise.resolve(engine)
  }
  if (!isWebGLAvailable()) {
    // Soft skip — do not sticky-block; probe may recover / cache may refresh.
    pageTurnDiag('warm-skip', {
      reason: 'webgl-unavailable',
      outcome: webglProbeDetail?.outcome ?? null,
      creationError: webglProbeDetail?.creationError ?? null,
      status: getArabicBookStatus(),
    })
    return Promise.resolve(null)
  }
  preloadArabicBookPages()
  pageTurnDiag('warm-start', { mobile, status: getArabicBookStatus() })
  warming = ensureArabicBook(mobile)
    .then((book) => {
      if (!book) warming = null
      pageTurnDiag('warm-done', { ok: !!book, status: getArabicBookStatus() })
      return book
    })
    .catch((error) => {
      warming = null
      console.warn('[page-turn] warmArabicBook failed', error)
      pageTurnDiag('warm-fail', { error: String(error) })
      markWebGLBlocked(`warm failed: ${String(error)}`)
      return null
    })
  return warming
}

export function parkArabicBook() {
  if (!engine) return
  engine.setSheet(ARABIC_BOOK_START_SHEET)
  forceCanvasVisible()
  pageTurnDiag('park-sheet', { sheet: engine.sheet })
}

export function disposeArabicBook() {
  destroyEngine()
  if (hostEl?.parentElement) hostEl.remove()
  hostEl = null
}
