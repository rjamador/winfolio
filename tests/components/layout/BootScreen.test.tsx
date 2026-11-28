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
    expect(screen.getByRole('button', { name: 'Skip animation' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onSkip).toHaveBeenCalledOnce()
  })
})
