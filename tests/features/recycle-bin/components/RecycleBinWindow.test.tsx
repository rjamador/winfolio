import { render, screen } from '@testing-library/react'
import { RecycleBinWindow } from '@/features/recycle-bin'
import { SettingsProvider } from '@/providers/SettingsProvider'

describe('RecycleBinWindow', () => {
  it('shows the empty bin message', () => {
    render(
      <SettingsProvider>
        <RecycleBinWindow />
      </SettingsProvider>,
    )
    expect(screen.getByText(/recycle bin is empty/i)).toBeInTheDocument()
  })
})
