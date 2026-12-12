export type BookConfig = Record<string, Record<string, unknown>>

export type BookGpuOptions = {
  maxPixelRatio?: number
  shadowMapSize?: number
  antialias?: boolean
  preserveDrawingBuffer?: boolean
  powerPreference?: WebGLPowerPreference
  shadows?: boolean
  sheetSegments?: number
}

export type CreateBookOptions = {
  pageCount: number
  renderPage: (
    index: number,
    size: { width: number; height: number },
  ) => Promise<CanvasImageSource | string | null> | CanvasImageSource | string | null
  pageColor?: string
  config?: BookConfig
  paper?: string | Record<string, unknown>
  start?: number
  autoOpen?: boolean
  gpu?: BookGpuOptions
  onSpread?: (sheet: number, pages: { left: number | null; right: number | null }) => void
  onReady?: () => void
}

export type BookHandle = {
  next: () => void
  prev: () => void
  jumpTo: (sheet: number) => void
  goToPage: (index: number) => void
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
  setPaper: (input: unknown) => Promise<unknown>
  tunePaper: (partial: unknown) => Promise<unknown>
  refreshPage: (p: number) => void
  set: (path: string | object, value?: unknown) => void
  destroy: () => void
  readonly paper: Record<string, unknown>
  readonly config: BookConfig
  readonly sheet: number
  readonly sheetCount: number
  readonly active: boolean
}

export declare const DEFAULT_CONFIG: BookConfig
export declare function mergeConfig(base: BookConfig, over?: BookConfig): BookConfig
export declare function createBook(host: HTMLElement, options: CreateBookOptions): BookHandle
