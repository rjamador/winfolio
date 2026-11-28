import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BootScreen } from '@/components/layout/BootScreen'
import { DesktopShell } from '@/components/layout/DesktopShell'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { queryClient } from '@/lib/queryClient'
import { SettingsProvider } from '@/providers/SettingsProvider'
import type { Locale } from '@/providers/settings'
import { WindowManagerProvider } from '@/providers/WindowManagerProvider'
import { parseRoute, pathForLocale } from '@/routes/paths'
import { seoHead } from '@/seo'

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
    )
  : null

/** Desktop + first-visit boot splash. */
function Shell() {
  const { pathname } = useLocation()
  // Show the nostalgic boot on the home page. Direct links open the content immediately.
  const [booting, setBooting] = useState(
    () => import.meta.env.MODE !== 'test' && parseRoute(pathname).section === null,
  )

  return (
    <WindowManagerProvider>
      <DesktopShell />
      {booting && <BootScreen onDone={() => setBooting(false)} />}
    </WindowManagerProvider>
  )
}

function App() {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const { locale } = parseRoute(pathname)

  useLayoutEffect(() => {
    const head = document.head
    head.querySelectorAll('[data-winfolio-seo]').forEach((node) => {
      node.remove()
    })
    head.insertAdjacentHTML('beforeend', seoHead(pathname))
  }, [pathname])

  const changeLocale = (next: Locale) => {
    if (next === locale) return
    void navigate(pathForLocale(pathname, next) + search + hash, { replace: true })
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SettingsProvider routeLocale={locale} onLocaleChange={changeLocale}>
          <Shell />
        </SettingsProvider>
        {ReactQueryDevtools && (
          <Suspense fallback={null}>
            <ReactQueryDevtools initialIsOpen={false} />
          </Suspense>
        )}
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
