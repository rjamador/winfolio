import { useMenu } from '@/hooks/useMenu'

type StartMenuProps = {
  open: boolean
  onClose: () => void
  label?: string
  /** Menu items (e.g. buttons/links). */
  children: React.ReactNode
  /** Text shown vertically on the navy side stripe. */
  brand?: string
  /**
   * The toggle button that opens this menu. Clicks on it are not treated as
   * "outside", so the trigger can close the menu itself without the
   * outside-click handler reopening it.
   */
  triggerRef?: React.RefObject<HTMLElement | null>
}

/**
 * The Start menu panel with the classic navy side stripe. Closes on Escape and
 * on outside click. Pure UI: it knows nothing about which sections exist —
 * callers pass items as children. Renders nothing while closed.
 */
export function StartMenu({
  open,
  onClose,
  children,
  brand = 'Winfolio',
  label = 'Start menu',
  triggerRef,
}: StartMenuProps) {
  const { menuRef, onKeyDown } = useMenu({ onClose, triggerRef, triggerToggles: true, open })

  if (!open) return null

  return (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      onKeyDown={onKeyDown}
      className="bevel-raised flex w-full bg-w95-bg"
    >
      <div aria-hidden className="flex w-6 items-end justify-center bg-w95-titlebar pb-2">
        <span className="rotate-180 text-w95 font-bold text-w95-titlebar-text [writing-mode:vertical-rl]">
          {brand}
        </span>
      </div>
      <ul role="none" className="flex min-w-40 flex-1 flex-col py-1">
        {children}
      </ul>
    </div>
  )
}
