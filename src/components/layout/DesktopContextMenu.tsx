import { useMenu } from '@/hooks/useMenu'
import { useT } from '@/i18n'

type DesktopContextMenuProps = {
  x: number
  y: number
  triggerRef?: React.RefObject<HTMLElement | null>
  onClose: () => void
  onMinimizeAll: () => void
  onRefresh: () => void
  onProperties: () => void
}

/**
 * The classic right-click desktop menu (Minimize All Windows / Refresh /
 * Properties). Positioned at the cursor; closes on outside click, Escape, or
 * item choice.
 */
export function DesktopContextMenu({
  x,
  y,
  triggerRef,
  onClose,
  onMinimizeAll,
  onRefresh,
  onProperties,
}: DesktopContextMenuProps) {
  const { menuRef, onKeyDown, dismiss } = useMenu({ onClose, triggerRef })

  const { t } = useT()
  const run = (fn: () => void) => () => {
    dismiss()
    fn()
  }

  const itemClass = 'win95-row-hover focus-ring flex w-full px-4 py-1 text-left text-w95'

  return (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={t('desktop.menu')}
      onKeyDown={onKeyDown}
      style={{ left: `clamp(0px, ${x}px, 100% - 11rem)`, top: `clamp(0px, ${y}px, 100% - 7rem)` }}
      className="bevel-raised absolute z-[1500] w-44 bg-w95-bg py-1"
    >
      <button
        type="button"
        role="menuitem"
        tabIndex={-1}
        className={itemClass}
        onClick={run(onMinimizeAll)}
      >
        {t('desktop.minimizeAll')}
      </button>
      <button
        type="button"
        role="menuitem"
        tabIndex={-1}
        className={itemClass}
        onClick={run(onRefresh)}
      >
        {t('desktop.refresh')}
      </button>
      <hr className="my-1 border-0 border-t border-t-w95-shadow" />
      <button
        type="button"
        role="menuitem"
        tabIndex={-1}
        className={itemClass}
        onClick={run(onProperties)}
      >
        {t('desktop.properties')}
      </button>
    </div>
  )
}
