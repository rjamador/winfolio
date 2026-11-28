import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'

const MENU_ITEM = '[role="menuitem"]'

type UseMenuOptions = {
  onClose: () => void
  triggerRef?: RefObject<HTMLElement | null>
  triggerToggles?: boolean
  open?: boolean
}

/** Manages focus and dismissal for desktop menus. */
export function useMenu({
  onClose,
  triggerRef,
  triggerToggles = false,
  open = true,
}: UseMenuOptions) {
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (open && menu) (menu.querySelector<HTMLElement>(MENU_ITEM) ?? menu).focus()
  }, [open])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return
      const onToggle = triggerToggles && triggerRef?.current?.contains(event.target)
      if (!onToggle && !menuRef.current?.contains(event.target)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [open, onClose, triggerRef, triggerToggles])

  const dismiss = () => {
    onClose()
    triggerRef?.current?.focus({ preventScroll: true })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      dismiss()
      return
    }

    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(MENU_ITEM))
    if (!items.length) return
    const focused = document.activeElement
    const current = focused instanceof HTMLElement ? items.indexOf(focused) : -1
    let next: number
    switch (event.key) {
      case 'ArrowDown':
        next = (current + 1) % items.length
        break
      case 'ArrowUp':
        next = current <= 0 ? items.length - 1 : current - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = items.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    items[next]?.focus()
  }

  return { menuRef, onKeyDown, dismiss }
}
