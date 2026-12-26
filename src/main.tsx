import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cairo/500.css'
import '@fontsource/cairo/700.css'
import '@fontsource/cairo/800.css'
import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/500.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/noto-sans-arabic/400.css'
import App from './App.tsx'
import { preloadInitialPage } from './components/transition/PageTurnRouter.tsx'
import './styles/global.css'
import './styles/motion.css'
import './styles/editorial.css'

if (import.meta.env.DEV) {
  void Promise.all([import('./content/validate.ts'), import('./content/selectors.ts')]).then(
    ([{ summarize, validateContent }, { contentSource, currentLinks }]) => {
      const { errors, warnings } = summarize(validateContent(contentSource, currentLinks))
      for (const issue of errors) console.error(`[content] ${issue.message}`)
      if (warnings.length > 0) console.info(`[content] ${warnings.length} warning(s); run npm run validate:content`)
    },
  )
}

const root = document.getElementById('root')!
let mounted = false
function mount() {
  if (mounted) return
  mounted = true
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

if (root.querySelector('[data-prerendered]')) {
  const timer = window.setTimeout(mount, 4000)
  void preloadInitialPage(window.location.pathname)
    .catch(() => undefined)
    .finally(() => {
      window.clearTimeout(timer)
      mount()
    })
} else {
  mount()
}
