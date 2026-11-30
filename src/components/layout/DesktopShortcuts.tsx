import { clsx } from 'clsx'
import { type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { DesktopIcon } from '@/components/win95/DesktopIcon'
import { DesktopIconArt } from '@/components/win95/DesktopIconArt'

type Cell = { column: number; row: number }
type GridSize = { columns: number; rows: number }
type Shortcut = { id: string; label: string; icon: string }
type Placements = Partial<Record<string, Cell>>
type Point = { x: number; y: number }
type SelectionBox = { left: number; top: number; width: number; height: number }
type SelectionDrag = {
  pointerId: number
  start: Point
  pinnedIds: string[]
  icons: { id: string; rect: DOMRect }[]
}

const CELL_WIDTH = 88
const CELL_HEIGHT = 84
const GRID_PADDING = 8
const MARQUEE_THRESHOLD = 5

function pointInDesktop(event: PointerEvent<HTMLDivElement>, desktop: DOMRect): Point {
  return {
    x: Math.max(0, Math.min(event.clientX - desktop.left, desktop.width)),
    y: Math.max(0, Math.min(event.clientY - desktop.top, desktop.height)),
  }
}

function getMarquee(event: PointerEvent<HTMLDivElement>, drag: SelectionDrag) {
  const desktop = event.currentTarget.getBoundingClientRect()
  const end = pointInDesktop(event, desktop)
  const box: SelectionBox = {
    left: Math.min(drag.start.x, end.x),
    top: Math.min(drag.start.y, end.y),
    width: Math.abs(end.x - drag.start.x),
    height: Math.abs(end.y - drag.start.y),
  }
  if (Math.hypot(box.width, box.height) < MARQUEE_THRESHOLD) return null

  const left = desktop.left + box.left
  const top = desktop.top + box.top
  const ids = new Set(drag.pinnedIds)
  for (const { id, rect } of drag.icons) {
    if (
      rect.left < left + box.width &&
      rect.right > left &&
      rect.top < top + box.height &&
      rect.bottom > top
    ) {
      ids.add(id)
    }
  }
  return { box, ids }
}

function cellKey({ column, row }: Cell): string {
  return `${column}:${row}`
}

function gridContains(cell: Cell, { columns, rows }: GridSize): boolean {
  return cell.column >= 0 && cell.column < columns && cell.row >= 0 && cell.row < rows
}

function arrangeShortcuts(shortcuts: Shortcut[], saved: Placements, grid: GridSize) {
  const placements: Placements = {}
  const occupied = new Map<string, string>()

  for (const { id } of shortcuts) {
    const cell = saved[id]
    if (!cell || !gridContains(cell, grid) || occupied.has(cellKey(cell))) continue
    placements[id] = cell
    occupied.set(cellKey(cell), id)
  }

  let index = 0
  for (const { id } of shortcuts) {
    if (placements[id]) continue
    while (index < grid.columns * grid.rows) {
      const cell = { column: Math.floor(index / grid.rows), row: index % grid.rows }
      index += 1
      if (occupied.has(cellKey(cell))) continue
      placements[id] = cell
      occupied.set(cellKey(cell), id)
      break
    }
  }

  return { placements, occupied }
}

function moveShortcuts(
  arrangement: ReturnType<typeof arrangeShortcuts>,
  ids: string[],
  grid: GridSize,
  columns: number,
  rows: number,
): Placements | null {
  if (columns === 0 && rows === 0) return null
  const destinations: Placements = {}
  for (const id of ids) {
    const origin = arrangement.placements[id]
    if (!origin) return null
    const cell = { column: origin.column + columns, row: origin.row + rows }
    const occupant = arrangement.occupied.get(cellKey(cell))
    if (!gridContains(cell, grid) || (occupant && !ids.includes(occupant))) return null
    destinations[id] = cell
  }
  return destinations
}

type DesktopShortcutsProps = {
  shortcuts: Shortcut[]
  desktopSize: { width: number; height: number } | null
  selectedIds: string[]
  refreshing: boolean
  onSelect: (ids: string[]) => void
  onOpen: (id: string) => void
}

export function DesktopShortcuts({
  shortcuts,
  desktopSize,
  selectedIds,
  refreshing,
  onSelect,
  onOpen,
}: DesktopShortcutsProps) {
  const [saved, setSaved] = useState<Placements>({})
  const [dragTarget, setDragTarget] = useState<{
    id: string
    columns: number
    rows: number
  } | null>(null)
  const selectionRef = useRef<SelectionDrag | null>(null)
  const [marquee, setMarquee] = useState<ReturnType<typeof getMarquee>>(null)
  const isDesktop = desktopSize !== null

  useLayoutEffect(() => {
    if (!desktopSize) {
      selectionRef.current = null
      setMarquee(null)
      setDragTarget(null)
    }
  }, [desktopSize])

  const startSelection = (event: PointerEvent<HTMLDivElement>) => {
    const layer = event.currentTarget
    if (!isDesktop || event.button !== 0 || event.target !== layer || selectionRef.current) return

    selectionRef.current = {
      pointerId: event.pointerId,
      start: pointInDesktop(event, layer.getBoundingClientRect()),
      pinnedIds: event.ctrlKey || event.metaKey ? selectedIds : [],
      icons: [...layer.querySelectorAll<HTMLButtonElement>('button[data-shortcut-id]')].flatMap(
        (icon) => {
          const id = icon.dataset.shortcutId
          return id ? [{ id, rect: icon.getBoundingClientRect() }] : []
        },
      ),
    }
    layer.setPointerCapture?.(event.pointerId)
  }

  const updateSelection = (event: PointerEvent<HTMLDivElement>) => {
    const drag = selectionRef.current
    if (drag && drag.pointerId === event.pointerId) setMarquee(getMarquee(event, drag))
  }

  const finishSelection = (event: PointerEvent<HTMLDivElement>) => {
    const drag = selectionRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (event.type === 'pointerup') {
      const selected = getMarquee(event, drag)
      onSelect(selected ? [...selected.ids] : drag.pinnedIds)
    }
    selectionRef.current = null
    setMarquee(null)
  }

  const grid = desktopSize && {
    columns: Math.max(1, Math.floor((desktopSize.width - 2 * GRID_PADDING) / CELL_WIDTH)),
    rows: Math.max(1, Math.floor((desktopSize.height - 2 * GRID_PADDING) / CELL_HEIGHT)),
  }
  const arrangement = grid && arrangeShortcuts(shortcuts, saved, grid)
  const groupFor = (id: string) => (selectedIds.includes(id) ? selectedIds : [id])
  const preview =
    grid && arrangement && dragTarget
      ? moveShortcuts(
          arrangement,
          groupFor(dragTarget.id),
          grid,
          dragTarget.columns,
          dragTarget.rows,
        )
      : null

  const move = (id: string, columns: number, rows: number, commit: boolean) => {
    if (!arrangement || !grid) return

    if (commit) {
      setDragTarget(null)
      const destinations = moveShortcuts(arrangement, groupFor(id), grid, columns, rows)
      if (destinations) setSaved({ ...arrangement.placements, ...destinations })
    } else {
      setDragTarget((previous) =>
        previous?.id === id && previous.columns === columns && previous.rows === rows
          ? previous
          : { id, columns, rows },
      )
    }
  }

  return (
    <div
      onPointerDown={startSelection}
      onPointerMove={updateSelection}
      onPointerUp={finishSelection}
      onPointerCancel={finishSelection}
      onLostPointerCapture={finishSelection}
      className={clsx(
        'relative p-2',
        grid
          ? 'grid h-full touch-none content-start items-start select-none'
          : 'flex shrink-0 flex-wrap gap-3',
        refreshing && 'opacity-0',
      )}
      style={
        grid
          ? {
              gridTemplateColumns: `repeat(${grid.columns}, ${CELL_WIDTH}px)`,
              gridTemplateRows: `repeat(${grid.rows}, ${CELL_HEIGHT}px)`,
              padding: GRID_PADDING,
            }
          : undefined
      }
    >
      {shortcuts.map(({ id, label, icon }) => {
        const selected = selectedIds.includes(id)
        const cell = preview?.[id] ?? arrangement?.placements[id]
        return (
          <DesktopIcon
            key={id}
            label={label}
            shortcutId={id}
            icon={<DesktopIconArt name={icon} />}
            selected={isDesktop && (marquee ? marquee.ids.has(id) : selected)}
            onClick={() => (isDesktop ? onSelect([id]) : onOpen(id))}
            onDoubleClick={() => onOpen(id)}
            placement={
              cell && {
                row: cell.row + 1,
                column: cell.column + 1,
                selectForMove: () => {
                  if (!selected) onSelect([id])
                },
                toggleSelection: () =>
                  onSelect(
                    selected ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
                  ),
                drag: (x, y, commit) =>
                  move(id, Math.round(x / CELL_WIDTH), Math.round(y / CELL_HEIGHT), commit),
                cancel: () => setDragTarget(null),
                nudge: (columns, rows) => move(id, columns, rows, true),
              }
            }
          />
        )
      })}
      {isDesktop && marquee && (
        <div
          aria-hidden
          className="desktop-selection-box pointer-events-none absolute"
          style={marquee.box}
        />
      )}
    </div>
  )
}
