import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

/**
 * UI handlers save to IndexedDB without awaiting; a failure (e.g. storage quota full after many photos)
 * must reach the user instead of vanishing.
 */
window.addEventListener('unhandledrejection', (e) => {
  console.error(e.reason)
  alert("Une modification n'a pas pu être enregistrée. L'espace du navigateur est peut-être plein.")
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
