import { clsx } from 'clsx'
import { useLayoutEffect, useState } from 'react'
import { DesktopIcon } from '@/components/win95/DesktopIcon'
import { DesktopIconArt } from '@/components/win95/DesktopIconArt'

type Cell = { column: number; row: number }
type GridSize = { columns: number; rows: number }
type Shortcut = { id: string; label: string; icon: string }
type Placements = Partial<Record<string, Cell>>

const CELL_WIDTH = 88
const CELL_HEIGHT = 84
const GRID_PADDING = 8

function cellKey({ column, row }: Cell): string {
  return `${column}:${row}`
}

function gridContains(cell: Cell, { columns, rows }: GridSize): boolean {
  return cell.column >= 0 && cell.column < columns && cell.row >= 0 && cell.row < rows
}

function arrangeShortcuts(shortcuts: Shortcut[], saved: Placements, grid: GridSize) {
  const placements: Placements = {}
  const occupied = new Set<string>()

  for (const { id } of shortcuts) {
    const cell = saved[id]
    if (!cell || !gridContains(cell, grid) || occupied.has(cellKey(cell))) continue
    placements[id] = cell
    occupied.add(cellKey(cell))
  }

  let index = 0
  for (const { id } of shortcuts) {
    if (placements[id]) continue
    while (index < grid.columns * grid.rows) {
      const cell = { column: Math.floor(index / grid.rows), row: index % grid.rows }
      index += 1
      if (occupied.has(cellKey(cell))) continue
      placements[id] = cell
      occupied.add(cellKey(cell))
      break
    }
  }

  return { placements, occupied }
}

type DesktopShortcutsProps = {
  shortcuts: Shortcut[]
  desktopSize: { width: number; height: number } | null
  selectedId: string | null
  refreshing: boolean
  onSelect: (id: string) => void
  onOpen: (id: string) => void
}

export function DesktopShortcuts({
  shortcuts,
  desktopSize,
  selectedId,
  refreshing,
  onSelect,
  onOpen,
}: DesktopShortcutsProps) {
  const [saved, setSaved] = useState<Placements>({})
  const [dragTarget, setDragTarget] = useState<{ id: string; cell: Cell } | null>(null)
  const isDesktop = desktopSize !== null

  useLayoutEffect(() => {
    if (!isDesktop) setDragTarget(null)
  }, [isDesktop])

  const grid = desktopSize && {
    columns: Math.max(1, Math.floor((desktopSize.width - 2 * GRID_PADDING) / CELL_WIDTH)),
    rows: Math.max(1, Math.floor((desktopSize.height - 2 * GRID_PADDING) / CELL_HEIGHT)),
  }
  const arrangement = grid && arrangeShortcuts(shortcuts, saved, grid)

  const move = (id: string, columns: number, rows: number, commit: boolean) => {
    const origin = arrangement?.placements[id]
    if (!origin || !grid) return
    const cell = { column: origin.column + columns, row: origin.row + rows }
    const free = gridContains(cell, grid) && !arrangement.occupied.has(cellKey(cell))

    if (commit) {
      setDragTarget(null)
      if (free) setSaved({ ...arrangement.placements, [id]: cell })
    } else {
      setDragTarget((previous) => {
        if (!free) return null
        if (previous?.id === id && cellKey(previous.cell) === cellKey(cell)) return previous
        return { id, cell }
      })
    }
  }

  return (
    <div
      className={clsx(
        'relative p-2',
        grid ? 'grid h-full content-start items-start' : 'flex shrink-0 flex-wrap gap-3',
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
        const cell =
          dragTarget?.id === id &&
          grid &&
          gridContains(dragTarget.cell, grid) &&
          !arrangement?.occupied.has(cellKey(dragTarget.cell))
            ? dragTarget.cell
            : arrangement?.placements[id]
        return (
          <DesktopIcon
            key={id}
            label={label}
            icon={<DesktopIconArt name={icon} />}
            selected={selectedId === id}
            onClick={() => (isDesktop ? onSelect(id) : onOpen(id))}
            onDoubleClick={() => onOpen(id)}
            placement={
              cell && {
                row: cell.row + 1,
                column: cell.column + 1,
                drag: (x, y, commit) =>
                  move(id, Math.round(x / CELL_WIDTH), Math.round(y / CELL_HEIGHT), commit),
                cancel: () => setDragTarget(null),
                nudge: (columns, rows) => move(id, columns, rows, true),
              }
            }
          />
        )
      })}
    </div>
  )
}
