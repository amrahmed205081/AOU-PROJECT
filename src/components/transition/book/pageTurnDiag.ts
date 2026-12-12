/**
 * Production-safe page-turn diagnostics entry.
 * The real panel / console / window hooks live in pageTurnDiag.dev.ts and are
 * loaded only when import.meta.env.DEV is true (stripped from production builds).
 */

type DevDiagModule = typeof import('./pageTurnDiag.dev.ts')

let devDiag: DevDiagModule | null = null
let devDiagLoading: Promise<DevDiagModule> | null = null
const pending: Array<[string, Record<string, unknown> | undefined]> = []

function loadDevDiag(): Promise<DevDiagModule> {
  if (devDiag) return Promise.resolve(devDiag)
  if (!devDiagLoading) {
    devDiagLoading = import('./pageTurnDiag.dev.ts').then((mod) => {
      devDiag = mod
      mod.installPageTurnDiag()
      for (const [tag, extra] of pending.splice(0)) {
        mod.logPageTurnDiag(tag, extra)
      }
      return mod
    })
  }
  return devDiagLoading
}

/** No-op in production. In DEV, logs snapshots and refreshes the on-page panel. */
export function pageTurnDiag(tag: string, extra?: Record<string, unknown>): void {
  if (!import.meta.env.DEV) return
  if (devDiag) {
    devDiag.logPageTurnDiag(tag, extra)
    return
  }
  pending.push([tag, extra])
  void loadDevDiag()
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  void loadDevDiag()
}
