import { clsx } from 'clsx'
import { Button95 } from './Button95'

function suppressContextMenu(footer: HTMLElement | null) {
  if (!footer) return
  const preventDefault = (event: MouseEvent) => event.preventDefault()
  footer.addEventListener('contextmenu', preventDefault)
  return () => footer.removeEventListener('contextmenu', preventDefault)
}

type TaskbarProps = {
  /** Open-window buttons (or any taskbar items) rendered between Start and clock. */
  children?: React.ReactNode
  onStartClick?: () => void
  /** Whether the Start menu is open, for the pressed Start-button look. */
  startActive?: boolean
  /** Forwarded to the Start button so a StartMenu can exclude it from outside-click. */
  startButtonRef?: React.Ref<HTMLButtonElement>
  /** Start button label (also its accessible name). */
  startLabel?: string
  /** Start button icon. */
  startIcon?: React.ReactNode
  /** System-tray node, rendered just left of the clock. */
  tray?: React.ReactNode
  /** Clock/tray node. */
  clock?: React.ReactNode
  /** When set, the clock becomes a button that calls this on activation. */
  onClockActivate?: () => void
  /** Accessible name for the clock button (e.g. "Open Date/Time properties"). */
  clockLabel?: string
}

/**
 * Fixed bottom taskbar: Start button, open-window buttons, and a clock tray.
 */
export function Taskbar({
  children,
  onStartClick,
  startActive,
  startButtonRef,
  startLabel = 'Start',
  startIcon,
  tray,
  clock,
  onClockActivate,
  clockLabel,
}: TaskbarProps) {
  return (
    <footer
      ref={suppressContextMenu}
      className="bevel-raised flex h-[var(--taskbar-height)] w-full items-center gap-1 bg-w95-bg px-0.5"
    >
      <Button95
        ref={startButtonRef}
        onClick={onStartClick}
        aria-label={startLabel}
        aria-haspopup="menu"
        aria-expanded={startActive ?? false}
        pressable={false}
        className={clsx('font-bold', startActive && 'bevel-sunken')}
      >
        <span className="inline-flex items-center gap-1">
          {startIcon}
          {startLabel}
        </span>
      </Button95>

      <div className="flex flex-1 items-center gap-1 overflow-x-auto">{children}</div>

      {tray}

      {clock != null &&
        (onClockActivate ? (
          <button
            type="button"
            onClick={onClockActivate}
            aria-label={clockLabel}
            className="bevel-sunken focus-ring cursor-default px-2 py-0.5 text-w95 tabular-nums"
          >
            {clock}
          </button>
        ) : (
          <div className="bevel-sunken px-2 py-0.5 text-w95 tabular-nums">{clock}</div>
        ))}
    </footer>
  )
}
