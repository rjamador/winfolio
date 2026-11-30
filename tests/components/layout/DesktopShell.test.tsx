import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, assert, vi } from 'vitest'
import { DESKTOP_QUERY } from '@/components/win95/Window'
import { routes } from '@/routes/router'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

function renderApp(initialEntries: string[] = ['/']) {
  const router = createMemoryRouter(routes, { initialEntries })
  return render(<RouterProvider router={router} />)
}

function useDesktopViewport() {
  const matchMedia = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === DESKTOP_QUERY,
  }))
}

function mockResponsiveViewport() {
  const media = new EventTarget()
  let matches = true
  const matchMedia = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    if (query !== DESKTOP_QUERY) return matchMedia(query)
    return Object.assign(media, {
      media: query,
      matches,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })
  })
  return (desktop: boolean) => {
    matches = desktop
    Object.assign(media, { matches })
    act(() => media.dispatchEvent(new Event('change')))
  }
}

describe('DesktopShell', () => {
  it('opens only About on first load', async () => {
    renderApp()
    expect(await screen.findByRole('region', { name: 'About' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1)
    expect(screen.queryByRole('region', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it('opens only the requested window on a direct route', async () => {
    renderApp(['/experience'])
    expect(await screen.findByRole('region', { name: 'Experience' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1)
  })

  it('returns focus to Start when the last window closes', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(await screen.findByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus()
  })

  it.each(['{Enter}', ' '])('opens the desktop shortcut with %j', async (key) => {
    useDesktopViewport()
    const user = userEvent.setup()
    renderApp()
    const resume = await screen.findByRole('button', { name: 'Resume' })
    resume.focus()
    await user.keyboard(key)
    expect(await screen.findByRole('region', { name: 'Resume' })).toHaveFocus()
  })

  it('only drops desktop shortcuts into free grid cells', async () => {
    useDesktopViewport()
    renderApp()
    const about = await screen.findByRole('region', { name: 'About' })
    const launcher = within(screen.getByRole('main'))
    const icon = launcher.getByRole('button', { name: 'Stack' })
    const projects = launcher.getByRole('button', { name: 'Projects' })
    expect(icon).toHaveStyle({ gridColumn: '1', gridRow: '3' })

    fireEvent.pointerDown(icon, { button: 0, pointerId: 1, clientX: 20, clientY: 192 })
    fireEvent.pointerMove(icon, { pointerId: 1, clientX: 20, clientY: 108 })
    fireEvent.pointerUp(icon, { pointerId: 1, clientX: 20, clientY: 108 })
    expect(icon).toHaveStyle({ gridColumn: '1', gridRow: '3' })
    expect(projects).toHaveStyle({ gridColumn: '1', gridRow: '2' })

    fireEvent.pointerDown(icon, { button: 0, pointerId: 1, clientX: 20, clientY: 192 })
    fireEvent.pointerMove(icon, { pointerId: 1, clientX: 151, clientY: 205 })
    fireEvent.pointerUp(icon, { pointerId: 1, clientX: 151, clientY: 205 })
    expect(icon).toHaveStyle({ gridColumn: '2', gridRow: '3' })
    fireEvent.click(icon, { detail: 1 })
    fireEvent.doubleClick(icon, { detail: 2 })
    expect(about).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Stack' })).not.toBeInTheDocument()
  })

  it('moves selected shortcuts as a group only when every destination is available', async () => {
    useDesktopViewport()
    const user = userEvent.setup()
    renderApp()
    await screen.findByRole('region', { name: 'About' })
    const launcher = within(screen.getByRole('main'))
    const stack = launcher.getByRole('button', { name: 'Stack' })
    const experience = launcher.getByRole('button', { name: 'Experience' })
    const resume = launcher.getByRole('button', { name: 'Resume' })
    await user.click(stack)
    experience.focus()
    await user.keyboard('{Control>} {/Control}')
    expect(stack).toHaveAttribute('aria-pressed', 'true')
    expect(experience).toHaveAttribute('aria-pressed', 'true')

    const dragStack = (dx: number, dy: number) => {
      fireEvent.pointerDown(stack, { button: 0, pointerId: 1, clientX: 20, clientY: 192 })
      fireEvent.pointerMove(stack, { pointerId: 1, clientX: 20 + dx, clientY: 192 + dy })
      fireEvent.pointerUp(stack, { pointerId: 1, clientX: 20 + dx, clientY: 192 + dy })
    }

    dragStack(0, 84)
    expect(stack).toHaveStyle({ gridColumn: '1', gridRow: '3' })
    expect(experience).toHaveStyle({ gridColumn: '1', gridRow: '4' })
    expect(resume).toHaveStyle({ gridColumn: '1', gridRow: '5' })

    dragStack(88, 0)
    expect(stack).toHaveStyle({ gridColumn: '2', gridRow: '3' })
    expect(experience).toHaveStyle({ gridColumn: '2', gridRow: '4' })

    await user.keyboard('{Shift>}{ArrowDown}{/Shift}')
    expect(stack).toHaveStyle({ gridColumn: '2', gridRow: '4' })
    expect(experience).toHaveStyle({ gridColumn: '2', gridRow: '5' })
  })

  it('selects only the shortcuts inside a marquee dragged across the desktop', async () => {
    useDesktopViewport()
    renderApp()
    await screen.findByRole('region', { name: 'About' })
    const shortcuts = within(screen.getByRole('main'))
    const stack = shortcuts.getByRole('button', { name: 'Stack' })
    const experience = shortcuts.getByRole('button', { name: 'Experience' })
    const resume = shortcuts.getByRole('button', { name: 'Resume' })
    const layer = stack.parentElement
    assert.isNotNull(layer)
    vi.spyOn(layer, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 900, 700))
    vi.spyOn(stack, 'getBoundingClientRect').mockReturnValue(new DOMRect(18, 196, 64, 60))
    vi.spyOn(experience, 'getBoundingClientRect').mockReturnValue(new DOMRect(18, 280, 64, 60))
    vi.spyOn(resume, 'getBoundingClientRect').mockReturnValue(new DOMRect(18, 364, 64, 60))

    fireEvent.pointerDown(layer, { button: 0, pointerId: 1, clientX: 95, clientY: 350 })
    fireEvent.pointerMove(layer, { pointerId: 1, clientX: 13, clientY: 188 })
    expect(layer.querySelector('.desktop-selection-box')).toHaveStyle({
      left: '3px',
      top: '168px',
      width: '82px',
      height: '162px',
    })
    expect(stack).toHaveAttribute('aria-pressed', 'true')
    expect(experience).toHaveAttribute('aria-pressed', 'true')
    expect(resume).toHaveAttribute('aria-pressed', 'false')

    fireEvent.pointerUp(layer, { pointerId: 1, clientX: 13, clientY: 188 })
    expect(layer.querySelector('.desktop-selection-box')).not.toBeInTheDocument()
    expect(stack).toHaveAttribute('aria-pressed', 'true')
    expect(experience).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the active window, focused control, and icon placement when switching layouts', async () => {
    const setDesktop = mockResponsiveViewport()
    const user = userEvent.setup()
    renderApp()
    await screen.findByRole('region', { name: 'About' })
    const icon = within(screen.getByRole('main')).getByRole('button', { name: 'Resume' })
    icon.focus()
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}{Enter}')
    expect(icon).toHaveStyle({ gridColumn: '2', gridRow: '5' })
    const resume = await screen.findByRole('region', { name: 'Resume' })
    const frame = await within(resume).findByTitle('Résumé (PDF)')
    const close = within(resume).getByRole('button', { name: 'Close' })
    close.focus()

    setDesktop(false)
    expect(screen.getByRole('region', { name: 'Resume' })).toBe(resume)
    expect(within(resume).getByTitle('Résumé (PDF)')).toBe(frame)
    expect(close).toHaveFocus()
    expect(icon.style.gridColumn).toBe('')

    setDesktop(true)
    expect(icon).toHaveStyle({ gridColumn: '2', gridRow: '5' })
    expect(close).toHaveFocus()
  })

  it('moves focus within Start and returns it on Escape', async () => {
    const user = userEvent.setup()
    renderApp()
    const start = await screen.findByRole('button', { name: 'Start' })
    start.focus()
    await user.keyboard('{Enter}')
    expect(start).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu', { name: 'Start menu' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'About' })).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Projects' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(start).toHaveAttribute('aria-expanded', 'false')
    expect(start).toHaveFocus()
  })

  it('opens the context menu on the desktop surface and leaves window context menus alone', async () => {
    useDesktopViewport()
    renderApp()
    const closeButton = await screen.findByRole('button', { name: 'Close' })

    fireEvent.contextMenu(closeButton)
    expect(screen.queryByRole('menu', { name: 'Desktop' })).not.toBeInTheDocument()

    fireEvent.contextMenu(screen.getByRole('main'))
    expect(screen.getByRole('menu', { name: 'Desktop' })).toBeInTheDocument()
  })

  it('suppresses the native context menu on the taskbar and its controls', async () => {
    useDesktopViewport()
    renderApp()
    const taskbar = await screen.findByRole('contentinfo')
    expect(fireEvent.contextMenu(taskbar)).toBe(false)
    expect(fireEvent.contextMenu(within(taskbar).getByRole('button', { name: 'Start' }))).toBe(
      false,
    )
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('opens the desktop context menu with Shift+F10 and restores focus on Escape', async () => {
    useDesktopViewport()
    const user = userEvent.setup()
    renderApp()
    const resume = await screen.findByRole('button', { name: 'Resume' })
    resume.focus()
    await user.keyboard('{Shift>}{F10}{/Shift}')
    const menu = screen.getByRole('menu', { name: 'Desktop' })
    const items = within(menu).getAllByRole('menuitem')
    expect(items[0]).toHaveFocus()
    await user.keyboard('{End}')
    expect(items.at(-1)).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(menu).not.toBeInTheDocument()
    expect(resume).toHaveFocus()
  })

  it('makes inactive carousel pages inert and keeps observing the remaining window on close', async () => {
    const user = userEvent.setup()
    const observe = vi.spyOn(window.IntersectionObserver.prototype, 'observe')
    renderApp()
    await screen.findByRole('region', { name: 'About' })
    await user.click(screen.getByRole('button', { name: 'Projects' }))
    const projects = await screen.findByRole('region', { name: 'Projects' })
    const projectsPage = document.getElementById('window-projects')
    const aboutPage = document.getElementById('window-about')
    assert.isNotNull(projectsPage)
    assert.isNotNull(aboutPage)
    expect(observe).toHaveBeenCalledWith(projectsPage)
    expect(aboutPage).toHaveAttribute('inert')
    expect(projectsPage).not.toHaveAttribute('inert')
    observe.mockClear()

    await user.click(within(projects).getByRole('button', { name: 'Close' }))
    expect(projectsPage).not.toBeInTheDocument()
    expect(aboutPage).not.toHaveAttribute('inert')
    expect(within(aboutPage).getByRole('region')).toHaveFocus()
    expect(observe).toHaveBeenCalledWith(aboutPage)
    expect(observe).not.toHaveBeenCalledWith(projectsPage)
  })
})
