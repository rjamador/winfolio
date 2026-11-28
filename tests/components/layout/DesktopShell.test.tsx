import { fireEvent, render, screen, within } from '@testing-library/react'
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
