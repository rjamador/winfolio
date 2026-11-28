import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './styles/index.css'
import { loadSettings } from './providers/settings'
import { pathForLocale } from './routes/paths'
import { routes } from './routes/router'

const root = document.getElementById('root')
if (!root) throw new Error('Missing the root element for Winfolio')

// Like Xololabs, honor the initial language preference at the root while
// keeping shared section URLs in the language they identify.
const { pathname, search, hash } = window.location
if (pathname === '/' && loadSettings().locale === 'es') {
  window.history.replaceState(
    window.history.state,
    '',
    pathForLocale(pathname, 'es') + search + hash,
  )
}

const router = createBrowserRouter(routes)

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
