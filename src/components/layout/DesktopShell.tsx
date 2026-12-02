import { clsx } from 'clsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { DateTimeDialog } from '@/components/layout/DateTimeDialog'
import { DesktopContextMenu } from '@/components/layout/DesktopContextMenu'
import { DesktopShortcuts } from '@/components/layout/DesktopShortcuts'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ShutDownScreen } from '@/components/layout/ShutDownScreen'
import { SystemTray } from '@/components/layout/SystemTray'
import {
  Button95,
  DESKTOP_QUERY,
  MessageBox,
  PixelIcon,
  StartMenu,
  Taskbar,
  Win95Loader,
  Window,
} from '@/components/win95'
import { AboutWindow } from '@/features/about'
import { useDesktopClickSound } from '@/hooks/useDesktopClickSound'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useTaskbarClock } from '@/hooks/useTaskbarClock'
import { useT } from '@/i18n'
import type { MessageKey } from '@/i18n/messages'
import { playSound } from '@/lib/sounds'
import { useWindowManager, type WindowState } from '@/providers/windowManager'
import { parseRoute, pathForLocale } from '@/routes/paths'
import { useLocalizedNavigate } from '@/routes/useLocalizedNavigate'
import { indexablePaths, seoFor } from '@/seo'

// Secondary feature window bodies are lazy-loaded; AboutWindow is eager so
// the default landing route renders without an extra chunk waterfall.
const ProjectsWindow = lazy(() =>
  import('@/features/projects').then((m) => ({ default: m.ProjectsWindow })),
)
const StackWindow = lazy(() => import('@/features/stack').then((m) => ({ default: m.StackWindow })))
const ExperienceWindow = lazy(() =>
  import('@/features/experience').then((m) => ({
    default: m.ExperienceWindow,
  })),
)
const SettingsWindow = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.SettingsWindow })),
)
const ResumeWindow = lazy(() =>
  import('@/features/resume').then((m) => ({ default: m.ResumeWindow })),
)
const OldPortfolioWindow = lazy(() =>
  import('@/features/old-portfolio').then((m) => ({
    default: m.OldPortfolioWindow,
  })),
)
const RecycleBinWindow = lazy(() =>
  import('@/features/recycle-bin').then((m) => ({
    default: m.RecycleBinWindow,
  })),
)

/** A launchable section of the portfolio (window metadata). */
type AppDefinition = {
  id: string
  title: string
  icon: string
  width: number
  height: number
}

// `icon` is a PixelIcon semantic name (see PixelIcon's registry).
const APPS: AppDefinition[] = [
  {
    id: 'about',
    title: 'About',
    icon: 'user',
    width: 440,
    height: 600,
  },
  {
    id: 'projects',
    title: 'Projects',
    icon: 'folder',
    width: 380,
    height: 300,
  },
  {
    id: 'stack',
    title: 'Stack',
    icon: 'laptop-code',
    width: 400,
    height: 572,
  },
  {
    id: 'experience',
    title: 'Experience',
    icon: 'briefcase',
    width: 420,
    height: 380,
  },
  {
    id: 'resume',
    title: 'Resume',
    icon: 'clipboard',
    width: 480,
    height: 600,
  },
  {
    id: 'old-portfolio',
    title: 'Old Portfolio',
    icon: 'globe',
    width: 760,
    height: 560,
  },
  {
    id: 'recycle-bin',
    title: 'Recycle Bin',
    icon: 'trash',
    width: 420,
    height: 300,
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: 'cog',
    width: 380,
    height: 440,
  },
]

/** Section title message key for an app id. */
function titleKey(id: string): MessageKey {
  return `section.${id}` as MessageKey
}

const CASCADE_STEP = 28
const CAROUSEL_ACTIVATION_THRESHOLD = 0.6

const WINDOW_BASE_X = 120
const WINDOW_BASE_Y = 24

// Keep a small gap between a spawned window and the desktop edges.
const SAFE_MARGIN = 8

/**
 * Clamp a window's spawn position so it sits fully inside the visible desktop
 * area. Fixed coordinates would otherwise push windows off-screen on small
 * desktops, causing the shell to scroll and clip the desktop icons. If a window
 * is larger than the area, it pins to the top-left margin so its title bar stays
 * reachable.
 */
function clampToDesktop(
  x: number,
  y: number,
  width: number,
  height: number,
  deskWidth: number,
  deskHeight: number,
): { x: number; y: number } {
  const maxX = Math.max(SAFE_MARGIN, deskWidth - width - SAFE_MARGIN)
  const maxY = Math.max(SAFE_MARGIN, deskHeight - height - SAFE_MARGIN)
  return {
    x: Math.min(Math.max(x, SAFE_MARGIN), maxX),
    y: Math.min(Math.max(y, SAFE_MARGIN), maxY),
  }
}

function buildPayload(app: AppDefinition, x: number, y: number): Omit<WindowState, 'zIndex'> {
  return {
    id: app.id,
    title: app.title,
    icon: app.icon,
    x,
    y,
    width: app.width,
    height: app.height,
    minimized: false,
  }
}

/**
 * Width + own padding for one mobile carousel page, based on its position in
 * the track. Edge pages (first/last) reserve a full peek toward their one
 * real neighbor and a smaller fixed "edge-gap" toward the empty side; that
 * edge-gap must be *this element's own* padding (not the container's, not a
 * margin) — mandatory scroll-snap always collapses a start/end-aligned page
 * flush against the scroll boundary, scrolling straight past any space that
 * isn't part of the snapped element's own box. Middle pages get a full peek
 * on both sides. Every peek-facing side also gets a small fixed px-1 so two
 * peeking windows don't render bevel-to-bevel. A page that's both first and
 * last (the only window open) gets a small edge-gap on both sides and no
 * peek at all.
 */
function carouselPageSizeClasses(isFirst: boolean, isLast: boolean): string {
  if (isFirst && isLast) return 'w-full px-[var(--carousel-edge-gap)]'
  if (isFirst) {
    return 'w-[calc(100%-var(--carousel-peek))] pl-[var(--carousel-edge-gap)] pr-1'
  }
  if (isLast) {
    return 'w-[calc(100%-var(--carousel-peek))] pr-[var(--carousel-edge-gap)] pl-1'
  }
  return 'w-[calc(100%-2*var(--carousel-peek))] px-1'
}

/** Which edge of the snapport a mobile carousel page aligns to when snapped. */
function carouselPageSnapClass(isFirst: boolean, isLast: boolean): string {
  if (isFirst) return 'snap-start'
  if (isLast) return 'snap-end'
  return 'snap-center'
}

function alignCarouselPage(root: HTMLElement, id: string) {
  const page = document.getElementById(`window-${id}`)
  if (!page || page.parentElement !== root) return
  const inline = !page.previousElementSibling
    ? 'start'
    : !page.nextElementSibling
      ? 'end'
      : 'center'
  page.scrollIntoView?.({ behavior: 'instant', inline, block: 'nearest' })
}

/** Renders a feature window body, isolated by an error boundary + lazy Suspense. */
function WindowBody({ id, selectedId }: { id: string; selectedId: string | null }) {
  const { t } = useT()
  let body: React.ReactNode = null
  if (id === 'about') body = <AboutWindow />
  else if (id === 'projects') body = <ProjectsWindow selectedId={selectedId} />
  else if (id === 'stack') body = <StackWindow />
  else if (id === 'experience') body = <ExperienceWindow />
  else if (id === 'settings') body = <SettingsWindow />
  else if (id === 'resume') body = <ResumeWindow />
  else if (id === 'old-portfolio') body = <OldPortfolioWindow />
  else if (id === 'recycle-bin') body = <RecycleBinWindow />

  return (
    <ErrorBoundary>
      <Suspense fallback={<Win95Loader label={t('loader.pleaseWait')} />}>{body}</Suspense>
    </ErrorBoundary>
  )
}

function TaskbarClock() {
  return useTaskbarClock()
}

/** The faux Windows 95 desktop: wallpaper, icons, floating windows, taskbar. */
export function DesktopShell({ announceStartup = false }: { announceStartup?: boolean }) {
  const wm = useWindowManager()
  const { t } = useT()
  const navigate = useLocalizedNavigate()
  const location = useLocation()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const prefersReducedMotion = usePrefersReducedMotion()
  useDesktopClickSound()
  const [startOpen, setStartOpen] = useState(false)
  const [selectedIcons, setSelectedIcons] = useState<string[]>([])
  const [desktopSize, setDesktopSize] = useState<{ width: number; height: number } | null>(null)
  // Easter-egg UI state: shutdown flow, the date/time dialog, and the desktop
  // right-click menu position.
  const [shutdown, setShutdown] = useState<'idle' | 'confirm' | 'down'>('idle')
  const [dateTimeOpen, setDateTimeOpen] = useState(false)
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
  } | null>(null)
  // Brief flag that blinks the icon layer, mimicking the classic F5 desktop redraw.
  const [refreshing, setRefreshing] = useState(false)
  const scrollTargetRef = useRef<string | null>(null)
  const startButtonRef = useRef<HTMLButtonElement>(null)
  const contextTriggerRef = useRef<HTMLElement | null>(null)

  const currentRoute = parseRoute(location.pathname)
  const otherLocale = currentRoute.locale === 'en' ? 'es' : 'en'
  const pageSeo = seoFor(location.pathname)
  const readingUrl = pageSeo.canonical ? `${location.pathname}?view=read` : null

  // Stable actions + a ref to the latest windows, so effects can depend on just
  // these functions instead of the whole `wm` object (which changes identity on
  // every window move/resize/focus and would make effects over-fire).
  const { openWindow, focusWindow: focusWindowInView } = wm
  const windowsRef = useRef(wm.windows)
  const desktopRef = useRef<HTMLElement>(null)
  const carouselRef = useRef<HTMLDivElement>(null)
  const focusedIdRef = useRef(wm.focusedId)
  useLayoutEffect(() => {
    windowsRef.current = wm.windows
    focusedIdRef.current = wm.focusedId
  }, [wm.windows, wm.focusedId])

  // Home opens About once. Shared URLs open just the requested app.
  const initializedRef = useRef(false)
  useEffect(() => {
    const initial = !initializedRef.current
    initializedRef.current = true
    if (initial && announceStartup) playSound('startup')

    const { section } = parseRoute(location.pathname)
    const id = section ?? (initial ? 'about' : null)
    const app = APPS.find((candidate) => candidate.id === id)
    if (!app || focusedIdRef.current === app.id) return

    scrollTargetRef.current = app.id
    const offset = windowsRef.current.length * CASCADE_STEP
    openWindow(buildPayload(app, WINDOW_BASE_X + offset, WINDOW_BASE_Y + offset))
  }, [announceStartup, location.pathname, openWindow])

  // Visible windows are ordered by when they were opened.
  const visibleWindows = wm.windows.filter((w) => !w.minimized)

  // Explicit navigation puts the active page on screen before keyboard input.
  const wasDesktopRef = useRef(isDesktop)
  useLayoutEffect(() => {
    const wasDesktop = wasDesktopRef.current
    wasDesktopRef.current = isDesktop
    if (isDesktop) {
      scrollTargetRef.current = null
      return
    }
    const id = wasDesktop ? wm.focusedId : scrollTargetRef.current
    if (!id || wm.focusedId !== id) return
    const root = carouselRef.current
    if (!root) return
    scrollTargetRef.current = null
    alignCarouselPage(root, id)
  }, [wm.focusedId, isDesktop])

  useLayoutEffect(() => {
    if (!isDesktop && contextMenu) {
      setContextMenu(null)
      contextTriggerRef.current?.focus({ preventScroll: true })
    }
  }, [isDesktop, contextMenu])

  // Mobile: the carousel is a horizontal scroll-snap strip (one window per
  // full-screen page). Swiping is the primary way to switch apps there, so an
  // IntersectionObserver keeps focus (active title bar + pressed Taskbar
  // button) and the URL synced to whichever page is actually in view, not
  // just to the last one explicitly tapped.
  //
  // Keyed off the set of open window ids (not `wm.windows` itself, which gets
  // a new array — and thus a new identity — on every focus/move/resize) and
  // off `location.pathname` (not the `pathFor` helper, a new function every
  // render). Depending on either unstable value would reconnect the observer
  // on every dispatch this effect itself causes — and a fresh observer always
  // re-sends its initial notification for whatever is currently in view, so
  // that reconnect would refire the callback and dispatch again, forever.
  const mobileWindowIds = visibleWindows.map((w) => w.id).join(',')
  useEffect(() => {
    if (isDesktop) return
    const root = carouselRef.current
    if (!root || !mobileWindowIds) return
    const route = parseRoute(location.pathname)
    const observer = new IntersectionObserver(
      (entries) => {
        // Pages peek into their neighbors' edges (see --carousel-peek), so
        // mid-swipe the outgoing and incoming page can briefly *both* clear
        // the threshold at once (each is judged against its own, narrower-
        // than-the-root width). Picking the highest ratio — not just the
        // first match — always resolves to whichever is actually more in view.
        const winner = entries
          .filter((entry) => entry.intersectionRatio >= CAROUSEL_ACTIVATION_THRESHOLD)
          .reduce<IntersectionObserverEntry | null>(
            (best, entry) =>
              !best || entry.intersectionRatio > best.intersectionRatio ? entry : best,
            null,
          )
        const id = winner?.target.id.replace(/^window-/, '')
        if (!id || id === focusedIdRef.current) return
        focusWindowInView(id)
        if (id !== route.section && id !== 'settings') {
          navigate(`/${id}`, { replace: true })
        }
      },
      { root, threshold: CAROUSEL_ACTIVATION_THRESHOLD },
    )
    for (const id of mobileWindowIds.split(',')) {
      const page = document.getElementById(`window-${id}`)
      if (page && root.contains(page)) observer.observe(page)
    }
    let width = root.clientWidth
    const alignOnResize = () => {
      const nextWidth = root.clientWidth
      if (nextWidth === width) return
      width = nextWidth
      const activeId = focusedIdRef.current
      if (activeId) alignCarouselPage(root, activeId)
    }
    window.addEventListener('resize', alignOnResize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', alignOnResize)
    }
  }, [mobileWindowIds, isDesktop, focusWindowInView, navigate, location.pathname])

  // Fit windows to the current desktop without overwriting their saved geometry.
  useLayoutEffect(() => {
    if (!isDesktop) return
    let frame = 0
    const measure = () => {
      frame = 0
      const desktop = desktopRef.current
      if (!desktop) return
      const width = desktop.clientWidth || window.innerWidth
      const height = desktop.clientHeight || window.innerHeight
      setDesktopSize((previous) =>
        previous?.width === width && previous.height === height ? previous : { width, height },
      )
    }
    const onResize = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [isDesktop])

  /** Shareable path for a window; preserves the project id while on a project. */
  const pathFor = (id: string) =>
    id === 'projects' && currentRoute.section === 'projects' && currentRoute.id
      ? `/projects/${currentRoute.id}`
      : `/${id}`

  // window → URL. Uses `replace` so window open/focus/close don't pile up history
  // entries (pressing Back would otherwise replay them and re-open windows).
  const openApp = (app: AppDefinition) => {
    setStartOpen(false)
    const existing = windowsRef.current.find((w) => w.id === app.id)
    if (!existing) playSound('open')
    if (app.id === currentRoute.section && existing) {
      activateWindow(app.id)
      return
    }
    if (app.id === wm.focusedId) focusWindowSurface(app.id)
    navigate(pathFor(app.id), { replace: true })
  }

  const focusWindow = (id: string) => {
    wm.focusWindow(id)
    // Bringing Settings forward to change a preference keeps the shared page URL.
    if (id !== currentRoute.section && id !== 'settings') {
      navigate(pathFor(id), { replace: true })
    }
  }

  const focusWindowSurface = (id: string) => {
    document.getElementById(`window-surface-${id}`)?.focus({ preventScroll: true })
  }

  const activateWindow = (id: string) => {
    if (windowsRef.current.find((w) => w.id === id)?.minimized) playSound('restore')
    if (wm.focusedId === id) focusWindowSurface(id)
    else scrollTargetRef.current = id
    focusWindow(id)
  }

  const hideWindow = (id: string, action: 'close' | 'minimize') => {
    playSound(action)
    if (action === 'close') wm.closeWindow(id)
    else wm.minimizeWindow(id)

    const next = wm.windows
      .filter((w) => w.id !== id && !w.minimized)
      .reduce<WindowState | undefined>(
        (top, w) => (!top || w.zIndex > top.zIndex ? w : top),
        undefined,
      )
    if (wm.focusedId === id) {
      if (next) {
        scrollTargetRef.current = next.id
        focusWindowInView(next.id)
      } else {
        startButtonRef.current?.focus({ preventScroll: true })
      }
    }
    if (currentRoute.section === id) {
      navigate(next && next.id !== 'settings' ? pathFor(next.id) : '/', { replace: true })
    }
  }

  const openSettings = () => {
    const settings = APPS.find((a) => a.id === 'settings')
    if (settings) openApp(settings)
  }

  const minimizeAllWindows = () => {
    if (windowsRef.current.some((w) => !w.minimized)) playSound('minimize')
    for (const entry of windowsRef.current) wm.minimizeWindow(entry.id)
    navigate('/', { replace: true })
  }

  const refreshDesktop = () => {
    setSelectedIcons([])
    if (prefersReducedMotion) return
    setRefreshing(true)
    window.setTimeout(() => setRefreshing(false), 120)
  }

  const showContextMenu = (x: number, y: number, trigger: HTMLElement | null) => {
    contextTriggerRef.current = trigger ?? startButtonRef.current
    setStartOpen(false)
    setContextMenu({ x, y })
  }

  const handleDesktopContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    if (!isDesktop || !(e.target instanceof Element) || e.target.closest('.win95-window-rnd')) {
      return
    }
    e.preventDefault()
    const desktop = e.currentTarget.getBoundingClientRect()
    const trigger = e.target.closest('button') ?? startButtonRef.current
    showContextMenu(e.clientX - desktop.left, e.clientY - desktop.top, trigger)
  }

  const handleDesktopContextKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if (
      !isDesktop ||
      !(e.target instanceof HTMLElement) ||
      e.target.closest('.win95-window-rnd, [role="menu"]')
    ) {
      return
    }
    if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return
    e.preventDefault()
    const desktop = e.currentTarget.getBoundingClientRect()
    const target = e.target.getBoundingClientRect()
    showContextMenu(target.left - desktop.left, target.bottom - desktop.top, e.target)
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-w95-desktop">
      {/*
        Desktop: icons + windows. On desktop, windows float (react-rnd, absolute)
        over a grid of icons. On mobile, icons collapse to a launcher row that
        stays pinned above a swipeable, full-screen carousel of windows (see
        below) — the Taskbar doubles as its app switcher.
      */}
      <main
        ref={desktopRef}
        onContextMenu={handleDesktopContextMenu}
        onKeyDown={handleDesktopContextKey}
        className={clsx(
          'relative min-h-0 flex-1',
          isDesktop ? 'overflow-hidden' : 'flex flex-col overflow-hidden',
        )}
      >
        <h1 className="sr-only">{pageSeo.title}</h1>
        <nav
          aria-label={
            currentRoute.locale === 'es' ? 'Secciones del portafolio' : 'Portfolio sections'
          }
          className="sr-only"
        >
          <ul>
            {indexablePaths.map((path) => {
              const href = pathForLocale(path, currentRoute.locale)
              return (
                <li key={path}>
                  <Link to={href}>{seoFor(href).pageTitle}</Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <DesktopShortcuts
          shortcuts={APPS.map((app) => ({
            id: app.id,
            label: t(titleKey(app.id)),
            icon: app.icon,
          }))}
          desktopSize={isDesktop ? desktopSize : null}
          selectedIds={selectedIcons}
          refreshing={refreshing}
          onSelect={setSelectedIcons}
          onOpen={(id) => {
            const app = APPS.find((candidate) => candidate.id === id)
            if (app) openApp(app)
          }}
        />

        <div
          ref={carouselRef}
          className={clsx(
            isDesktop
              ? 'pointer-events-none absolute inset-0'
              : 'win95-carousel flex min-h-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain',
            !isDesktop && !prefersReducedMotion && 'snap-x snap-mandatory',
          )}
        >
          {visibleWindows.map((w, i) => {
            const isActive = wm.focusedId === w.id
            const isFirst = i === 0
            const isLast = i === visibleWindows.length - 1
            const area = isDesktop ? desktopSize : null
            const width = area ? Math.min(w.width, area.width - 2 * SAFE_MARGIN) : w.width
            const height = area ? Math.min(w.height, area.height - 2 * SAFE_MARGIN) : w.height
            const pos = area ? clampToDesktop(w.x, w.y, width, height, area.width, area.height) : w

            return (
              <div
                key={w.id}
                id={`window-${w.id}`}
                inert={!isDesktop && !isActive}
                style={isDesktop ? { zIndex: w.zIndex } : undefined}
                className={clsx(
                  isDesktop ? 'absolute inset-0' : 'h-full shrink-0 py-2',
                  !isDesktop && carouselPageSizeClasses(isFirst, isLast),
                  !isDesktop && !prefersReducedMotion && carouselPageSnapClass(isFirst, isLast),
                  !isDesktop && !prefersReducedMotion && 'snap-always',
                  !isDesktop && !isActive && 'pointer-events-none opacity-70',
                  !isDesktop && 'motion-safe:transition-opacity motion-safe:duration-150',
                )}
              >
                <div className="relative h-full">
                  <Window
                    id={`window-surface-${w.id}`}
                    draggable
                    layout={isDesktop ? 'desktop' : 'mobile'}
                    title={t(titleKey(w.id))}
                    icon={w.icon ? <PixelIcon name={w.icon} /> : undefined}
                    active={isActive}
                    x={pos.x}
                    y={pos.y}
                    width={width}
                    height={height}
                    className="h-full"
                    onFocus={() => focusWindow(w.id)}
                    onMinimize={() => hideWindow(w.id, 'minimize')}
                    onClose={() => hideWindow(w.id, 'close')}
                    onDragStop={(x, y) => wm.moveWindow(w.id, x, y)}
                    onResizeStop={(nextWidth, nextHeight, x, y) =>
                      wm.resizeWindow(w.id, nextWidth, nextHeight, x, y)
                    }
                  >
                    <WindowBody id={w.id} selectedId={currentRoute.id} />
                  </Window>
                </div>
              </div>
            )
          })}
        </div>

        {/* Routed content (e.g. the themed 404) renders over the desktop. */}
        <Outlet />

        {isDesktop && contextMenu && (
          <DesktopContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            triggerRef={contextTriggerRef}
            onClose={() => setContextMenu(null)}
            onMinimizeAll={minimizeAllWindows}
            onRefresh={refreshDesktop}
            onProperties={openSettings}
          />
        )}
      </main>

      {/* Start menu: compact anchored panel on desktop, full-width on mobile. */}
      {startOpen && (
        <div
          className={clsx(
            'absolute bottom-[var(--taskbar-height)] left-0 z-[1000]',
            !isDesktop && 'right-0',
          )}
        >
          <StartMenu
            open
            label={t('start.menu')}
            onClose={() => setStartOpen(false)}
            triggerRef={startButtonRef}
          >
            {/* Recycle Bin is a desktop-only icon (authentic), not a Start item. */}
            {APPS.filter((app) => app.id !== 'recycle-bin').map((app) => (
              <li key={app.id} role="none">
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => openApp(app)}
                  className="win95-row-hover focus-ring flex w-full items-center gap-2 px-3 py-1 text-left"
                >
                  <PixelIcon name={app.icon} />
                  {t(titleKey(app.id))}
                </button>
              </li>
            ))}
            <li aria-hidden>
              <hr className="my-1 border-0 border-t border-t-w95-shadow" />
            </li>
            <li role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  setStartOpen(false)
                  playSound('ding')
                  setShutdown('confirm')
                }}
                className="win95-row-hover focus-ring flex w-full items-center gap-2 px-3 py-1 text-left"
              >
                <PixelIcon name="power" />
                {t('start.shutDown')}
              </button>
            </li>
          </StartMenu>
        </div>
      )}

      <Taskbar
        onStartClick={() => {
          if (!startOpen) playSound('menu')
          setStartOpen((v) => !v)
        }}
        startActive={startOpen}
        startButtonRef={startButtonRef}
        startLabel={t('taskbar.start')}
        startIcon={<PixelIcon name="grid" />}
        tray={
          <>
            {readingUrl && (
              <a className="bevel-raised focus-ring px-1 text-w95" href={readingUrl}>
                {currentRoute.locale === 'es' ? 'Texto' : 'Text'}
              </a>
            )}
            <Link
              className="bevel-raised focus-ring px-1 text-w95"
              to={pathForLocale(location.pathname, otherLocale) + location.search + location.hash}
              hrefLang={otherLocale}
              lang={otherLocale}
              aria-label={otherLocale === 'es' ? 'Español' : 'English'}
            >
              {otherLocale.toUpperCase()}
            </Link>
            {isDesktop && <SystemTray />}
          </>
        }
        clock={<TaskbarClock />}
        onClockActivate={isDesktop ? () => setDateTimeOpen(true) : undefined}
        clockLabel={t('datetime.title')}
      >
        {wm.windows.map((w) => {
          const title = t(titleKey(w.id))
          const active = wm.focusedId === w.id && !w.minimized
          return (
            <Button95
              key={w.id}
              pressable={false}
              compact={!isDesktop}
              aria-label={title}
              aria-pressed={active}
              className={clsx(
                active && 'bevel-sunken',
                // Desktop: share width, cap, and truncate. + left-aligned icon/label.
                // Mobile: compact icon-only chips that stay small as windows pile up.
                isDesktop ? 'min-w-0 max-w-40 flex-1 text-left' : 'shrink-0',
              )}
              onClick={() => {
                if (w.minimized || wm.focusedId !== w.id) {
                  activateWindow(w.id)
                } else {
                  hideWindow(w.id, 'minimize')
                }
              }}
            >
              <span className="inline-flex min-w-0 items-center gap-1">
                {w.icon && <PixelIcon name={w.icon} />}
                {isDesktop && <span className="truncate">{title}</span>}
              </span>
            </Button95>
          )
        })}
      </Taskbar>

      {/* Mounted only while open so the clock initializes at the current time. */}
      {dateTimeOpen && <DateTimeDialog open onClose={() => setDateTimeOpen(false)} />}

      <MessageBox
        open={shutdown === 'confirm'}
        title={t('shutdown.title')}
        message={t('shutdown.confirm')}
        icon={<PixelIcon name="power" size={24} />}
        buttons={['ok', 'cancel']}
        onOk={() => setShutdown('down')}
        onCancel={() => setShutdown('idle')}
      />

      {shutdown === 'down' && <ShutDownScreen />}
    </div>
  )
}
