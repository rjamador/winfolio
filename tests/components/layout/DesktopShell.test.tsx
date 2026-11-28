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

describe('DesktopShell', () => {
  it('opens the content windows + Settings on first load', async () => {
    renderApp()
    const closeButtons = await screen.findAllByRole('button', { name: 'Close' })
    expect(closeButtons).toHaveLength(4)
  })

  it('closes a window via its title-bar close button', async () => {
    const user = userEvent.setup()
    renderApp()
    const closeButtons = await screen.findAllByRole('button', { name: 'Close' })
    expect(closeButtons).toHaveLength(4)

    const [firstCloseButton] = closeButtons
    assert.isDefined(firstCloseButton)
    await user.click(firstCloseButton)
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(3)
  })

  it('toggles the Start menu open and closed', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findAllByRole('button', { name: 'Close' })

    expect(screen.queryByRole('menu', { name: 'Start menu' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('menu', { name: 'Start menu' })).toBeInTheDocument()
  })

  it('opens the context menu on the desktop surface and leaves window context menus alone', async () => {
    const matchMedia = window.matchMedia.bind(window)
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...matchMedia(query),
      matches: query === DESKTOP_QUERY,
    }))
    renderApp()
    const [closeButton] = await screen.findAllByRole('button', { name: 'Close' })
    assert.isDefined(closeButton)

    fireEvent.contextMenu(closeButton)
    expect(screen.queryByRole('menu', { name: 'Desktop' })).not.toBeInTheDocument()

    fireEvent.contextMenu(screen.getByRole('main'))
    expect(screen.getByRole('menu', { name: 'Desktop' })).toBeInTheDocument()
  })

  it('updates the observed carousel pages after a window closes', async () => {
    const user = userEvent.setup()
    const observe = vi.spyOn(window.IntersectionObserver.prototype, 'observe')
    renderApp()
    await screen.findAllByRole('button', { name: 'Close' })

    const settingsPage = document.getElementById('window-settings')
    assert.isNotNull(settingsPage)
    expect(observe).toHaveBeenCalledWith(settingsPage)
    observe.mockClear()

    await user.click(within(settingsPage).getByRole('button', { name: 'Close' }))
    expect(settingsPage).not.toBeInTheDocument()
    expect(observe).toHaveBeenCalledTimes(3)
    expect(observe).not.toHaveBeenCalledWith(settingsPage)
  })
})
