import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BootScreen } from '@/components/layout/BootScreen'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { queryClient } from '@/lib/queryClient'
import { SettingsProvider } from '@/providers/SettingsProvider'
import type { Locale } from '@/providers/settings'
import { WindowManagerProvider } from '@/providers/WindowManagerProvider'
import { parseRoute, pathForLocale } from '@/routes/paths'
import { seoHead } from '@/seo'

const DesktopShell = lazy(() =>
  import('@/components/layout/DesktopShell').then((m) => ({ default: m.DesktopShell })),
)

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
    )
  : null

/** Shows the startup screen until the desktop module is ready. */
function Shell() {
  const { pathname } = useLocation()
  const prefersReducedMotion = usePrefersReducedMotion()
  const [skipped, setSkipped] = useState(false)
  const showSplash = !skipped && !prefersReducedMotion
  const announceStartup = showSplash && parseRoute(pathname).section === null

  return (
    <WindowManagerProvider>
      <Suspense fallback={<BootScreen onSkip={showSplash ? () => setSkipped(true) : undefined} />}>
        <DesktopShell announceStartup={announceStartup} />
      </Suspense>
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
