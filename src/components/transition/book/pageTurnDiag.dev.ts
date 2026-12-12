/**
 * DEV-only page-turn diagnostics implementation.
 * Loaded only when import.meta.env.DEV is true — never shipped to production.
 */

export type PageTurnDiagSnapshot = {
  tag: string
  t: number
  host: boolean
  hostConnected: boolean
  hostParent: string | null
  hostClass: string | null
  hostInline: string | null
  hostClient: [number, number] | null
  hostComputed: Record<string, string> | null
  canvas: boolean
  canvasConnected: boolean
  canvasBuffer: [number, number] | null
  canvasClient: [number, number] | null
  canvasComputed: Record<string, string> | null
  turnOverlay: boolean
  contextLost: boolean | string | null
  engineActive: boolean | null
  engineSheet: number | null
  notes?: string
}

const LOG_PREFIX = '[page-turn:diag]'
const PANEL_ID = 'page-turn-diag-panel'

type DiagWindow = Window & {
  __pageTurnDiag?: PageTurnDiagSnapshot[]
  __arabicBookEngine?: { active: boolean; sheet: number }
  __pageTurnDiagHelp?: string
}

const PAGE_TURN_DIAG_HELP = `
Page-turn diagnostics (temporary, DEV only)
- Press Ctrl+Shift+K to open/close the on-page panel
- Use "Copy diagnostics" in the panel
- Or DevTools: copy(window.__pageTurnDiag)
- Key tags: router-mode-decision, webgl-probe, webgl2-context-created,
  webgl-context-created, get-context-returned-null, get-context-threw,
  context-already-lost, browser-webgl-unavailable, warm-start/done/skip,
  ensure-create-start, renderer-create-ok/fail, canvas-attached,
  layer-fallback-decision, webgl-blocked
- Status helper: window.__arabicBookStatus?.()
`.trim()

function diagBag() {
  const w = window as DiagWindow
  return (w.__pageTurnDiag ??= [])
}

export function logPageTurnDiag(tag: string, extra?: Record<string, unknown>) {
  const host = document.querySelector('.arabic-book-host') as HTMLElement | null
  const canvas = host?.querySelector('canvas') as HTMLCanvasElement | null
  const turn = document.querySelector('.page-turn')

  let contextLost: boolean | string | null = null
  if (canvas) {
    try {
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
      contextLost = gl ? (gl as WebGLRenderingContext).isContextLost() : 'no-gl-handle'
    } catch (error) {
      contextLost = `err:${error instanceof Error ? error.message : String(error)}`
    }
  }

  const hostCs = host ? getComputedStyle(host) : null
  const canvasCs = canvas ? getComputedStyle(canvas) : null

  const snap: PageTurnDiagSnapshot = {
    tag,
    t: Math.round(performance.now()),
    host: !!host,
    hostConnected: !!host?.isConnected,
    hostParent: host?.parentElement?.tagName ?? null,
    hostClass: host?.className ?? null,
    hostInline: host?.getAttribute('style')?.slice(0, 160) ?? null,
    hostClient: host ? [host.clientWidth, host.clientHeight] : null,
    hostComputed: hostCs
      ? {
          opacity: hostCs.opacity,
          visibility: hostCs.visibility,
          display: hostCs.display,
          zIndex: hostCs.zIndex,
          position: hostCs.position,
          width: hostCs.width,
          height: hostCs.height,
        }
      : null,
    canvas: !!canvas,
    canvasConnected: !!canvas?.isConnected,
    canvasBuffer: canvas ? [canvas.width, canvas.height] : null,
    canvasClient: canvas ? [canvas.clientWidth, canvas.clientHeight] : null,
    canvasComputed: canvasCs
      ? {
          opacity: canvasCs.opacity,
          visibility: canvasCs.visibility,
          display: canvasCs.display,
          zIndex: canvasCs.zIndex,
        }
      : null,
    turnOverlay: !!turn,
    contextLost,
    engineActive: null,
    engineSheet: null,
    notes: extra ? JSON.stringify(extra) : undefined,
  }

  const eng = (window as DiagWindow).__arabicBookEngine
  if (eng) {
    snap.engineActive = eng.active
    snap.engineSheet = eng.sheet
  }

  console.info(LOG_PREFIX, tag, snap)
  const bag = diagBag()
  bag.push(snap)
  if (bag.length > 80) bag.splice(0, bag.length - 80)

  refreshDiagPanelIfOpen()
  return snap
}

function fmtDims(d: [number, number] | null | undefined) {
  if (!d) return '—'
  return `${d[0]}×${d[1]}`
}

function fmtLost(v: boolean | string | null | undefined) {
  if (v === null || v === undefined) return '—'
  return String(v)
}

function buildCopyText(bag: PageTurnDiagSnapshot[]) {
  const header = ['tag', 't', 'hostClient', 'canvasBuffer', 'contextLost', 'hostOpacity', 'hostZ', 'notes'].join('\t')
  const rows = bag.map((d) =>
    [
      d.tag,
      d.t,
      d.hostClient ? d.hostClient.join('x') : '',
      d.canvasBuffer ? d.canvasBuffer.join('x') : '',
      d.contextLost ?? '',
      d.hostComputed?.opacity ?? '',
      d.hostComputed?.zIndex ?? '',
      d.notes ?? '',
    ].join('\t'),
  )
  return `${header}\n${rows.join('\n')}\n\n--- JSON ---\n${JSON.stringify(bag, null, 2)}`
}

function ensureDiagPanel(): HTMLElement {
  let panel = document.getElementById(PANEL_ID)
  if (panel) return panel

  panel = document.createElement('div')
  panel.id = PANEL_ID
  panel.setAttribute('data-temp-diag', 'page-turn')
  panel.hidden = true
  panel.innerHTML = `
    <div class="ptd-card" role="dialog" aria-label="Page-turn diagnostics">
      <div class="ptd-header">
        <strong>Page-turn diagnostics</strong>
        <span class="ptd-hint">Ctrl+Shift+K</span>
        <div class="ptd-actions">
          <button type="button" class="ptd-copy">Copy diagnostics</button>
          <button type="button" class="ptd-refresh">Refresh</button>
          <button type="button" class="ptd-close">Close</button>
        </div>
      </div>
      <p class="ptd-status" aria-live="polite"></p>
      <div class="ptd-table-wrap">
        <table class="ptd-table">
          <thead>
            <tr>
              <th>Event tag</th>
              <th>Host size</th>
              <th>Canvas buffer</th>
              <th>Context lost</th>
              <th>Host opacity</th>
              <th>Host z-index</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
      <label class="ptd-fallback-label">Manual copy fallback (select all → Ctrl+C)</label>
      <textarea class="ptd-fallback" readonly rows="6" spellcheck="false"></textarea>
    </div>
  `

  const style = document.createElement('style')
  style.setAttribute('data-temp-diag', 'page-turn')
  style.textContent = `
    #${PANEL_ID} {
      position: fixed;
      inset: auto 16px 16px auto;
      z-index: 10000;
      width: min(720px, calc(100vw - 24px));
      max-height: min(52vh, 420px);
      pointer-events: auto;
      font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #f6ead8;
    }
    #${PANEL_ID}[hidden] { display: none !important; }
    #${PANEL_ID} .ptd-card {
      background: rgba(26, 12, 12, 0.96);
      border: 1px solid rgba(201, 164, 92, 0.45);
      border-radius: 10px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.45);
      padding: 10px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: inherit;
    }
    #${PANEL_ID} .ptd-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    #${PANEL_ID} .ptd-hint {
      opacity: 0.65;
      font-size: 11px;
    }
    #${PANEL_ID} .ptd-actions {
      margin-inline-start: auto;
      display: flex;
      gap: 6px;
    }
    #${PANEL_ID} button {
      appearance: none;
      border: 1px solid rgba(201, 164, 92, 0.55);
      background: #5a1a16;
      color: #f6ead8;
      border-radius: 6px;
      padding: 4px 10px;
      font: inherit;
      cursor: pointer;
    }
    #${PANEL_ID} button:hover { border-color: #c9a45c; }
    #${PANEL_ID} .ptd-status {
      margin: 0;
      min-height: 1.2em;
      opacity: 0.85;
      color: #c9a45c;
    }
    #${PANEL_ID} .ptd-table-wrap {
      overflow: auto;
      max-height: 220px;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 6px;
    }
    #${PANEL_ID} .ptd-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    #${PANEL_ID} th, #${PANEL_ID} td {
      padding: 4px 6px;
      text-align: start;
      border-bottom: 1px solid rgba(255,255,255,0.06);
      white-space: nowrap;
    }
    #${PANEL_ID} th {
      position: sticky;
      top: 0;
      background: #3a1412;
      color: #c9a45c;
    }
    #${PANEL_ID} .ptd-fallback-label {
      font-size: 11px;
      opacity: 0.7;
    }
    #${PANEL_ID} .ptd-fallback {
      width: 100%;
      box-sizing: border-box;
      resize: vertical;
      min-height: 72px;
      background: #140808;
      color: #f6ead8;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 6px;
      padding: 6px;
      font: inherit;
    }
  `
  document.head.appendChild(style)
  document.body.appendChild(panel)

  panel.querySelector('.ptd-close')?.addEventListener('click', () => {
    panel!.hidden = true
  })
  panel.querySelector('.ptd-refresh')?.addEventListener('click', () => {
    renderDiagPanel()
  })
  panel.querySelector('.ptd-copy')?.addEventListener('click', () => {
    void copyDiagnostics()
  })

  return panel
}

function renderDiagPanel() {
  const panel = ensureDiagPanel()
  const bag = diagBag()
  const tbody = panel.querySelector('tbody')
  const fallback = panel.querySelector('.ptd-fallback') as HTMLTextAreaElement | null
  const status = panel.querySelector('.ptd-status')
  if (!tbody) return

  tbody.replaceChildren()
  const newestFirst = [...bag].reverse()
  for (const d of newestFirst) {
    const tr = document.createElement('tr')
    const cells = [
      d.tag,
      fmtDims(d.hostClient),
      fmtDims(d.canvasBuffer),
      fmtLost(d.contextLost),
      d.hostComputed?.opacity ?? '—',
      d.hostComputed?.zIndex ?? '—',
    ]
    for (const value of cells) {
      const td = document.createElement('td')
      td.textContent = value
      tr.appendChild(td)
    }
    tbody.appendChild(tr)
  }

  if (fallback) fallback.value = buildCopyText(bag)
  if (status) {
    status.textContent = bag.length
      ? `${bag.length} event(s) · newest first · navigate to capture more`
      : 'No events yet — navigate between pages, then Refresh'
  }
}

function refreshDiagPanelIfOpen() {
  const panel = document.getElementById(PANEL_ID)
  if (panel && !panel.hidden) renderDiagPanel()
}

async function copyDiagnostics() {
  const panel = ensureDiagPanel()
  const status = panel.querySelector('.ptd-status')
  const fallback = panel.querySelector('.ptd-fallback') as HTMLTextAreaElement | null
  const text = buildCopyText(diagBag())
  if (fallback) fallback.value = text

  try {
    await navigator.clipboard.writeText(text)
    if (status) status.textContent = 'Copied full diagnostics to clipboard'
    return
  } catch {
    /* fall through */
  }

  if (fallback) {
    fallback.focus()
    fallback.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    if (status) {
      status.textContent = ok
        ? 'Copied via fallback selection'
        : 'Clipboard blocked — select the text below and press Ctrl+C'
    }
    return
  }

  if (status) status.textContent = 'Copy failed'
}

function toggleDiagPanel() {
  const panel = ensureDiagPanel()
  panel.hidden = !panel.hidden
  if (!panel.hidden) renderDiagPanel()
}

export function installPageTurnDiag() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const w = window as DiagWindow
  if ((installPageTurnDiag as unknown as { _on?: boolean })._on) return
  ;(installPageTurnDiag as unknown as { _on?: boolean })._on = true

  w.__pageTurnDiagHelp = PAGE_TURN_DIAG_HELP

  window.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey && event.shiftKey)) return
    if (event.key !== 'K' && event.key !== 'k') return
    const target = event.target as HTMLElement | null
    if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return
    event.preventDefault()
    toggleDiagPanel()
  })
}
