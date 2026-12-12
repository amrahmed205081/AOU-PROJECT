/** Branded config matching the approved Arabic hardcover prototype (GPU-lean for Chrome). */

export const ARABIC_BOOK_PAGE_COLOR = '#efe0c4'

export const ARABIC_BOOK_PAGES = [
  '/book/cover.jpg',
  '/book/page-01.png',
  '/book/page-02.png',
  '/book/page-03.png',
  '/book/page-04.png',
  '/book/page-05.png',
  '/book/page-06.png',
] as const

/** Open on first interior spread (after cover). */
export const ARABIC_BOOK_START_SHEET = 1

/**
 * Renderer caps aimed at Chrome installations that hit GL_OUT_OF_MEMORY /
 * context loss (Intel + NVIDIA laptop GPUs with unstable GPU process).
 */
export const ARABIC_BOOK_GPU = {
  /** Cap CSS pixel ratio — 3× DPR framebuffers were a major VRAM consumer. */
  maxPixelRatio: 1.25,
  /** Shadow map was 2048²; 512² is enough for a soft contact shadow. */
  shadowMapSize: 512,
  antialias: false,
  /** Avoid retaining an extra backbuffer copy between frames. */
  preserveDrawingBuffer: false,
  /** Generated fine tooth — skips large cotton JPG GPU uploads. */
  paper: 'fine' as const,
  /** Mesh density for page curl (was 64). */
  sheetSegments: 32,
}

export function createArabicBookConfig(mobile: boolean) {
  return {
    cover: {
      hard: true,
      color: '#760d0b',
      overhang: mobile ? 0.022 : 0.028,
      thickness: mobile ? 0.03 : 0.038,
      raise: mobile ? 0.012 : 0.016,
      pressPages: 0.62,
      grain: 1.6,
      contrast: 0.08,
      bump: mobile ? 0.45 : 0.65,
      roughness: 0.78,
      metalness: 0.12,
      // Avoid loading a second scanned paper set for the boards.
      texture: 'smooth',
    },
    light: {
      ambient: 1.25,
      sun: mobile ? 3.0 : 3.4,
      sunX: -2.4,
      sunY: 4.8,
      sunZ: 4.0,
      shadow: mobile ? 0.4 : 0.55,
    },
    material: {
      metalness: 0.02,
      showThrough: 0.03,
      inkGloss: 0.1,
    },
    shape: {
      liftMaxX: 0.42,
      liftMaxZ: 0.045,
      liftDipX: 0.55,
      liftDipZ: 0.028,
      liftMidX: 0.5,
      liftMidZ: 0.018,
      liftEdgeZ: 0.022,
      wrinkle: 0.06,
    },
    book: {
      aspect: 1.333,
      // Was 896/640 — RGBA page textures dominate VRAM with mipmaps.
      pageWidth: mobile ? 384 : 512,
      visibleSheets: mobile ? 3 : 4,
      fit: mobile ? 0.94 : 0.9,
      perspective: mobile ? 32 : 28,
    },
    flip: {
      flipTime: mobile ? 0.72 : 0.95,
    },
    drag: {
      fallTime: mobile ? 0.7 : 0.9,
    },
    hover: {
      progress: 0,
    },
  }
}

/** Overlay duration ≈ flipTime + brief settle so the leaf finishes before reveal. */
export const TURN_MS = 1100
export const TURN_MOBILE_MS = 860
export const FADE_MS = 380
export const SAFETY_MS = 2800
