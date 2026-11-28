import { clsx } from 'clsx'

type DesktopIconProps = {
  label: string
  /** Image, emoji, or SVG shown above the label. */
  icon: React.ReactNode
  onClick?: () => void
  onDoubleClick?: () => void
  selected?: boolean
}

/**
 * Clickable desktop shortcut: icon above label, selectable state.
 * Built on `<button>` so it is keyboard-activatable and accessible.
 */
export function DesktopIcon({
  label,
  icon,
  onClick,
  onDoubleClick,
  selected = false,
}: DesktopIconProps) {
  return (
    <button
      type="button"
      onClick={(event) => {
        // A keyboard or assistive-technology click activates the shortcut.
        if (event.detail === 0 && onDoubleClick) onDoubleClick()
        else onClick?.()
      }}
      onDoubleClick={onDoubleClick}
      aria-label={label}
      aria-pressed={selected}
      className={clsx(
        'focus-ring desktop-icon-legible flex w-16 flex-col items-center gap-1 p-1 text-center',
        'text-w95 text-w95-light',
        selected && 'desktop-icon-selected',
      )}
    >
      <span aria-hidden className="text-3xl leading-none">
        {icon}
      </span>
      <span
        className={clsx(
          'max-w-full leading-tight',
          // Unselected: clip to one line with an ellipsis (avoids ugly mid-word
          // wraps). Selected: show the full label, wrapping as needed.
          selected
            ? 'whitespace-normal break-words bg-w95-titlebar text-w95-titlebar-text'
            : 'block truncate',
        )}
      >
        {label}
      </span>
    </button>
  )
}
