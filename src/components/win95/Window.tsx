import { clsx } from 'clsx'
import { useLayoutEffect, useRef } from 'react'
import { Rnd } from 'react-rnd'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { TitleBar } from './TitleBar'

type WindowProps = {
  id?: string
  title: string
  icon?: React.ReactNode
  active?: boolean
  children: React.ReactNode
  onMinimize?: () => void
  onMaximize?: () => void
  onClose?: () => void
  onFocus?: () => void
  className?: string
  /** Enables react-rnd drag/resize on desktop. Requires position props. */
  draggable?: boolean
  /** Keeps the same window mounted while the desktop switches layouts. */
  layout?: 'desktop' | 'mobile'
  x?: number
  y?: number
  width?: number
  height?: number
  zIndex?: number
  minWidth?: number
  minHeight?: number
  /** react-rnd movement bounds; defaults to the positioned parent. */
  bounds?: string
  onDragStop?: (x: number, y: number) => void
  onResizeStop?: (width: number, height: number, x: number, y: number) => void
}

const MIN_WIDTH = 240
const MIN_HEIGHT = 120

/** Breakpoint at which windows become draggable/resizable (see also DesktopShell). */
export const DESKTOP_QUERY = '(min-width: 1024px) and (min-height: 520px)'

/**
 * A Win95 window: raised surface with a TitleBar and a scrollable content area.
 *
 * On desktop, when `draggable` is set with position props, it is
 * draggable (by the title bar) and resizable via react-rnd. On smaller screens
 * — or when not draggable — it renders full-bleed in normal flow.
 */
export function Window({
  id,
  title,
  icon,
  active = true,
  children,
  onMinimize,
  onMaximize,
  onClose,
  onFocus,
  className,
  draggable = false,
  layout,
  x = 0,
  y = 0,
  width,
  height,
  zIndex,
  minWidth = MIN_WIDTH,
  minHeight = MIN_HEIGHT,
  bounds = 'parent',
  onDragStop,
  onResizeStop,
}: WindowProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const floats = draggable && (layout ? layout === 'desktop' : isDesktop)
  const surfaceRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const surface = surfaceRef.current
    if (active && surface && !surface.contains(document.activeElement)) {
      surface.focus({ preventScroll: true })
    }
  }, [active])

  const surface = (
    <section
      id={id}
      ref={surfaceRef}
      tabIndex={-1}
      aria-label={title}
      onMouseDown={onFocus}
      onFocus={(event) => {
        if (!active && event.target !== event.currentTarget) onFocus?.()
      }}
      className={clsx(
        // `relative` makes the window the containing block for any absolutely
        // positioned descendant (e.g. `sr-only` form inputs). Without it, on
        // mobile those inputs resolve against the desktop shell and get laid out
        // at the window's full horizontal offset in the carousel strip — far
        // off-screen — so focusing one scrolls the whole shell out of view.
        'bevel-raised focus-ring relative flex flex-col bg-w95-bg p-0.5',
        floats ? 'h-full w-full' : 'w-full',
        className,
      )}
    >
      <TitleBar
        title={title}
        icon={icon}
        active={active}
        onMinimize={onMinimize}
        onMaximize={onMaximize}
        onClose={onClose}
      />
      <div className="win95-scroll flex-1 overflow-auto p-2 text-w95">{children}</div>
    </section>
  )

  if (!floats && !(draggable && layout === 'mobile')) return surface

  return (
    <Rnd
      className={floats ? 'win95-window-rnd pointer-events-auto' : undefined}
      bounds={bounds}
      dragHandleClassName="win95-titlebar"
      disableDragging={!floats}
      enableResizing={floats}
      position={floats ? { x, y } : { x: 0, y: 0 }}
      size={
        floats
          ? { width: width ?? minWidth, height: height ?? minHeight }
          : { width: '100%', height: '100%' }
      }
      minWidth={floats ? minWidth : undefined}
      minHeight={floats ? minHeight : undefined}
      style={floats ? { zIndex } : undefined}
      onDragStop={(_e, d) => onDragStop?.(d.x, d.y)}
      onResizeStop={(_e, _dir, ref, _delta, pos) =>
        onResizeStop?.(ref.offsetWidth, ref.offsetHeight, pos.x, pos.y)
      }
    >
      {surface}
    </Rnd>
  )
}
