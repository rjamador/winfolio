import { clsx } from 'clsx'
import { type PointerEvent, useLayoutEffect, useRef } from 'react'

const DRAG_THRESHOLD = 5
const KEY_MOVES: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

type DesktopIconProps = {
  label: string
  shortcutId?: string
  icon: React.ReactNode
  /** Selects the icon on desktop or opens it in the mobile launcher. */
  onClick?: () => void
  onDoubleClick?: () => void
  selected?: boolean
  placement?: {
    row: number
    column: number
    selectForMove: () => void
    toggleSelection: () => void
    drag: (x: number, y: number, commit: boolean) => void
    cancel: () => void
    nudge: (columns: number, rows: number) => void
  }
}

/** A desktop shortcut that opens with a double click or keyboard activation. */
export function DesktopIcon({
  label,
  shortcutId,
  icon,
  onClick,
  onDoubleClick,
  selected = false,
  placement,
}: DesktopIconProps) {
  const movable = placement !== undefined
  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null)
  const draggedRef = useRef(false)

  useLayoutEffect(() => {
    if (!movable) {
      dragRef.current = null
      draggedRef.current = false
    }
  }, [movable])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (!movable || event.button !== 0 || dragRef.current) return
    draggedRef.current = false
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!placement || !drag || drag.pointerId !== event.pointerId) return
    const x = event.clientX - drag.x
    const y = event.clientY - drag.y
    if (!draggedRef.current) {
      if (Math.hypot(x, y) < DRAG_THRESHOLD) return
      draggedRef.current = true
      placement.selectForMove()
    }
    placement.drag(x, y, false)
  }

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!placement || !drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (!draggedRef.current) return
    if (event.type === 'pointerup')
      placement.drag(event.clientX - drag.x, event.clientY - drag.y, true)
    else placement.cancel()
  }

  return (
    <button
      type="button"
      data-shortcut-id={shortcutId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDragStart={(event) => {
        if (movable) event.preventDefault()
      }}
      onKeyDown={(event) => {
        if (!placement) return
        if (event.ctrlKey && event.key === ' ') {
          event.preventDefault()
          if (!event.repeat) placement.toggleSelection()
          return
        }
        const move = KEY_MOVES[event.key]
        if (!event.shiftKey || !move) return
        event.preventDefault()
        placement.selectForMove()
        placement.nudge(move.x, move.y)
      }}
      onClick={(event) => {
        // A keyboard or assistive-technology click activates the shortcut.
        if (event.detail !== 0 && draggedRef.current) return
        if (placement && (event.ctrlKey || event.metaKey)) placement.toggleSelection()
        else if (event.detail === 0 && onDoubleClick) onDoubleClick()
        else onClick?.()
      }}
      onDoubleClick={(event) => {
        if (!draggedRef.current && !event.ctrlKey && !event.metaKey) onDoubleClick?.()
      }}
      style={placement && { gridRow: placement.row, gridColumn: placement.column }}
      aria-label={label}
      aria-pressed={selected}
      aria-keyshortcuts={
        movable
          ? 'Control+Space Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown'
          : undefined
      }
      className={clsx(
        'focus-ring desktop-icon-legible flex w-16 flex-col items-center gap-1 p-1 text-center',
        'text-w95 text-w95-light',
        movable &&
          'max-h-[calc(100%-0.5rem)] touch-none cursor-grab select-none overflow-hidden active:cursor-grabbing',
        selected && 'desktop-icon-selected',
      )}
    >
      <span aria-hidden className="text-3xl leading-none">
        {icon}
      </span>
      <span
        className={clsx(
          'max-w-full leading-tight',
          selected
            ? 'line-clamp-2 whitespace-normal break-words bg-w95-titlebar text-w95-titlebar-text'
            : 'block truncate',
        )}
      >
        {label}
      </span>
    </button>
  )
}
