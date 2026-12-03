import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted Plus Jakarta Sans (SIL Open Font License) - only the weights the UI actually uses
// (Regular/Medium/SemiBold/Bold), imported per Fontsource's documented usage pattern.
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import './index.css'
import './shared/i18n/i18n.ts'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
