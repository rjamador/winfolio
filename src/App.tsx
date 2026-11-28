import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BootScreen } from '@/components/layout/BootScreen'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useT } from '@/i18n'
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

/** The splash covers the desktop chunk load on the home page. */
function Shell() {
  const { pathname } = useLocation()
  const { t } = useT()
  const prefersReducedMotion = usePrefersReducedMotion()
  const [skipped, setSkipped] = useState(false)
  const home = parseRoute(pathname).section === null
  const showBoot = home && !skipped && !prefersReducedMotion

  return (
    <WindowManagerProvider>
      <Suspense
        fallback={
          showBoot ? (
            <BootScreen onSkip={() => setSkipped(true)} />
          ) : (
            <p role="status" className="desktop-icon-legible p-4 text-w95-light">
              {t('loader.pleaseWait')}
            </p>
          )
        }
      >
        <DesktopShell announceStartup={showBoot} />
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
