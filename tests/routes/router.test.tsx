import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach } from 'vitest'
import { routes } from '@/routes/router'

afterEach(() => localStorage.clear())

function renderApp(initialEntries: string[] = ['/']) {
  const router = createMemoryRouter(routes, { initialEntries })
  render(<RouterProvider router={router} />)
  return router
}

describe('routing', () => {
  it('deep-links to a section: /about opens the About window', async () => {
    renderApp(['/about'])
    // Content windows open on load; the title bars expose Close controls.
    expect((await screen.findAllByRole('button', { name: 'Close' })).length).toBeGreaterThan(0)
    // "About" appears in the desktop icon and the window title bar.
    expect(screen.getAllByText('About').length).toBeGreaterThan(1)
  })

  it('renders a themed 404 for an unknown path', async () => {
    renderApp(['/does-not-exist'])
    expect(await screen.findByText('This page cannot be found.')).toBeInTheDocument()
  })

  it('opens Resume (not auto-opened) when its desktop icon is double-clicked', async () => {
    const user = userEvent.setup()
    renderApp(['/'])
    await screen.findAllByRole('button', { name: 'Close' })

    // Resume is on-demand — not part of the open-all set.
    expect(screen.queryByTitle('Résumé (PDF)')).not.toBeInTheDocument()
    await user.dblClick(screen.getByRole('button', { name: 'Resume' }))
    expect(await screen.findByTitle('Résumé (PDF)')).toBeInTheDocument()
  })

  it('deep-link /projects/:id opens the Projects window on that project detail', async () => {
    renderApp(['/projects/old-portfolio'])
    // End-to-end URL → data: the selected repo's description renders.
    expect(
      await screen.findByText(/Windows 95 desktop portfolio built with React/i),
    ).toBeInTheDocument()
  })

  it('switches languages on the same section and keeps its query and fragment', async () => {
    const user = userEvent.setup()
    const router = renderApp(['/projects?ref=portfolio#desktop'])
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://www.ramador.dev/projects',
    )

    await user.click(await screen.findByRole('radio', { name: 'Español' }))

    expect(router.state.location).toMatchObject({
      pathname: '/es/projects',
      search: '?ref=portfolio',
      hash: '#desktop',
    })
    expect(document.documentElement.lang).toBe('es')
    expect(document.title).toBe('Roberto Amador — Proyectos')
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://www.ramador.dev/es/projects',
    )
    expect(document.head.querySelector('link[hreflang="en"]')).toHaveAttribute(
      'href',
      'https://www.ramador.dev/projects',
    )
  })

  it('keeps a deep-linked project and its back action in Spanish', async () => {
    const user = userEvent.setup()
    const router = renderApp(['/es/projects/old-portfolio'])
    const back = await screen.findByRole('button', { name: '← Atrás' })
    expect(document.documentElement.lang).toBe('es')
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://www.ramador.dev/es/projects/old-portfolio',
    )
    expect(screen.getByRole('link', { name: 'Texto' })).toHaveAttribute(
      'href',
      '/es/projects/old-portfolio?view=read',
    )

    await user.click(back)
    await waitFor(() => expect(router.state.location.pathname).toBe('/es/projects'))
  })
})
