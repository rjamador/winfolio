import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BootScreen } from '@/components/layout/BootScreen'
import { SettingsProvider } from '@/providers/SettingsProvider'

describe('BootScreen', () => {
  it('announces loading and allows skipping with the keyboard', async () => {
    const user = userEvent.setup()
    const onSkip = vi.fn()
    render(
      <SettingsProvider>
        <BootScreen onSkip={onSkip} />
      </SettingsProvider>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Starting')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Skip intro' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onSkip).toHaveBeenCalledOnce()
  })

  it('keeps Winfolio branding and announces loading on the static screen', () => {
    render(
      <SettingsProvider routeLocale="es">
        <BootScreen />
      </SettingsProvider>,
    )
    expect(screen.getByText('Winfolio')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Iniciando…')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
