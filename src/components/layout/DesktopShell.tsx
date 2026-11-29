import { clsx } from 'clsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { DateTimeDialog } from '@/components/layout/DateTimeDialog'
import { DesktopContextMenu } from '@/components/layout/DesktopContextMenu'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ShutDownScreen } from '@/components/layout/ShutDownScreen'
import { SystemTray } from '@/components/layout/SystemTray'
import {
  Button95,
  DESKTOP_QUERY,
  DesktopIcon,
  DesktopIconArt,
  MessageBox,
  PixelIcon,
  StartMenu,
  Taskbar,
  Win95Loader,
  Window,
} from '@/components/win95'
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
import { seoFor } from '@/seo'

// Feature window bodies are lazy-loaded so each ships as its own chunk.
const AboutWindow = lazy(() => import('@/features/about').then((m) => ({ default: m.AboutWindow })))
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
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null)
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
  const readingUrl = seoFor(location.pathname).canonical ? `${location.pathname}?view=read` : null

  // Stable actions + a ref to the latest windows, so effects can depend on just
  // these functions instead of the whole `wm` object (which changes identity on
  // every window move/resize/focus and would make effects over-fire).
  const { openWindow, moveWindow, focusWindow: focusWindowInView } = wm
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
    const deskWidth = desktopRef.current?.clientWidth || window.innerWidth
    const deskHeight = desktopRef.current?.clientHeight || window.innerHeight
    const height =
      app.id === 'stack' && isDesktop
        ? Math.min(app.height, Math.max(120, deskHeight - 2 * SAFE_MARGIN))
        : app.height
    const pos = clampToDesktop(
      WINDOW_BASE_X + offset,
      WINDOW_BASE_Y + offset,
      app.width,
      height,
      deskWidth,
      deskHeight,
    )
    openWindow(buildPayload({ ...app, height }, pos.x, pos.y))
  }, [announceStartup, isDesktop, location.pathname, openWindow])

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
    const el = document.getElementById(`window-${id}`)
    if (!el) return
    scrollTargetRef.current = null
    const pages = wm.windows.filter((w) => !w.minimized)
    const index = pages.findIndex((w) => w.id === id)
    const inline = index <= 0 ? 'start' : index === pages.length - 1 ? 'end' : 'center'
    el.scrollIntoView?.({ behavior: 'instant', inline, block: 'nearest' })
  }, [wm.windows, wm.focusedId, isDesktop])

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
    return () => observer.disconnect()
  }, [mobileWindowIds, isDesktop, focusWindowInView, navigate, location.pathname])

  // Permanent safe area: when the viewport shrinks, nudge any window that now
  // falls outside the desktop back into view. Only out-of-bounds windows move,
  // so user-placed windows that still fit are left untouched. rAF coalesces the
  // burst of resize events into one pass.
  useEffect(() => {
    if (!isDesktop) return
    let frame = 0
    const reclamp = () => {
      frame = 0
      const deskWidth = desktopRef.current?.clientWidth || window.innerWidth
      const deskHeight = desktopRef.current?.clientHeight || window.innerHeight
      windowsRef.current.forEach((w) => {
        const pos = clampToDesktop(w.x, w.y, w.width, w.height, deskWidth, deskHeight)
        if (pos.x !== w.x || pos.y !== w.y) moveWindow(w.id, pos.x, pos.y)
      })
    }
    const onResize = () => {
      if (!frame) frame = requestAnimationFrame(reclamp)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [isDesktop, moveWindow])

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
    setSelectedIcon(null)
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
        over a column of icons. On mobile, icons collapse to a launcher row that
        stays pinned above a swipeable, full-screen carousel of windows (see
        below) — the Taskbar doubles as its app switcher.
      */}
      <main
        ref={desktopRef}
        onContextMenu={handleDesktopContextMenu}
        onKeyDown={handleDesktopContextKey}
        className={clsx(
          'relative flex-1',
          isDesktop ? 'overflow-hidden' : 'flex flex-col overflow-hidden',
        )}
      >
        <div
          className={clsx(
            'gap-3',
            // Desktop: bound the column to the desktop height (the area above the
            // taskbar) so icons wrap into a new column instead of sliding under
            // the taskbar as the viewport shrinks. `content-start` keeps wrapped
            // columns packed to the left. Mobile: a shrink-0 launcher row so it
            // never gets squeezed by the carousel below it.
            isDesktop
              ? 'flex h-full flex-col flex-wrap content-start p-2'
              : 'flex shrink-0 flex-row flex-wrap p-2',
            // A one-frame blink on "Refresh" (F5 desktop redraw nod).
            refreshing && 'opacity-0',
          )}
        >
          {APPS.map((app) => (
            <DesktopIcon
              key={app.id}
              label={t(titleKey(app.id))}
              icon={<DesktopIconArt name={app.icon} size={32} />}
              selected={selectedIcon === app.id}
              // Desktop: single click selects, double click opens. Touch/mobile:
              // a single tap opens and scrolls to the window.
              onClick={() => {
                if (isDesktop) {
                  setSelectedIcon(app.id)
                } else {
                  openApp(app)
                }
              }}
              onDoubleClick={() => openApp(app)}
            />
          ))}
        </div>

        {isDesktop ? (
          visibleWindows.map((w) => (
            <Window
              key={w.id}
              id={`window-surface-${w.id}`}
              draggable
              title={t(titleKey(w.id))}
              icon={w.icon ? <PixelIcon name={w.icon} /> : undefined}
              active={wm.focusedId === w.id}
              x={w.x}
              y={w.y}
              width={w.width}
              height={w.height}
              zIndex={w.zIndex}
              onFocus={() => focusWindow(w.id)}
              onMinimize={() => hideWindow(w.id, 'minimize')}
              onClose={() => hideWindow(w.id, 'close')}
              onDragStop={(x, y) => wm.moveWindow(w.id, x, y)}
              onResizeStop={(width, height, x, y) => wm.resizeWindow(w.id, width, height, x, y)}
            >
              <WindowBody id={w.id} selectedId={currentRoute.id} />
            </Window>
          ))
        ) : (
          <div
            ref={carouselRef}
            className={clsx(
              'win95-carousel flex flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain',
              !prefersReducedMotion && 'snap-x snap-mandatory',
            )}
          >
            {visibleWindows.map((w, i) => {
              const isActive = wm.focusedId === w.id
              const isFirst = i === 0
              const isLast = i === visibleWindows.length - 1
              return (
                <div
                  key={w.id}
                  id={`window-${w.id}`}
                  inert={!isActive}
                  className={clsx(
                    'h-full shrink-0 py-2 motion-safe:transition-opacity motion-safe:duration-150',
                    carouselPageSizeClasses(isFirst, isLast),
                    !prefersReducedMotion && carouselPageSnapClass(isFirst, isLast),
                    !prefersReducedMotion && 'snap-always',
                    // Peeking (non-active) pages dim slightly and ignore
                    // pointer input, so a stray tap on a sliver of the next
                    // window can't hit a control there or steal the swipe.
                    // No scale here on purpose — a transform on the
                    // not-yet-active last/first page throws off scroll-snap's
                    // own end-of-track math, leaving it short of its true
                    // rest position by a few px.
                    isActive ? 'opacity-100' : 'pointer-events-none opacity-70',
                  )}
                >
                  <Window
                    id={`window-surface-${w.id}`}
                    title={t(titleKey(w.id))}
                    icon={w.icon ? <PixelIcon name={w.icon} /> : undefined}
                    active={isActive}
                    className="h-full"
                    onFocus={() => focusWindow(w.id)}
                    onMinimize={() => hideWindow(w.id, 'minimize')}
                    onClose={() => hideWindow(w.id, 'close')}
                  >
                    <WindowBody id={w.id} selectedId={currentRoute.id} />
                  </Window>
                </div>
              )
            })}
          </div>
        )}

        {/* Routed content (e.g. the themed 404) renders over the desktop. */}
        <Outlet />

        {contextMenu && (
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
