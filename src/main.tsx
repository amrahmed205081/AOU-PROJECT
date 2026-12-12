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
import './styles/global.css'
import './styles/motion.css'

if (import.meta.env.DEV) {
  void Promise.all([import('./content/validate.ts'), import('./content/selectors.ts')]).then(
    ([{ summarize, validateContent }, { contentSource, currentLinks }]) => {
      const { errors, warnings } = summarize(validateContent(contentSource, currentLinks))
      for (const issue of errors) console.error(`[content] ${issue.message}`)
      if (warnings.length > 0) console.info(`[content] ${warnings.length} warning(s); run npm run validate:content`)
    },
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
