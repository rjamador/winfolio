import { render, screen, within } from '@testing-library/react'
import { StackWindow } from '@/features/stack/components/StackWindow'
import { SettingsProvider } from '@/providers/SettingsProvider'

it('lists the technologies under their respective categories', () => {
  render(
    <SettingsProvider routeLocale="en">
      <StackWindow />
    </SettingsProvider>,
  )

  const groups = {
    Languages: ['TypeScript', 'Go', 'C#'],
    Frontend: ['React'],
    Backend: ['Bun', 'Fiber', '.NET Core'],
    Databases: ['SQL Server', 'PostgreSQL'],
  }

  for (const [name, technologies] of Object.entries(groups)) {
    const group = within(screen.getByRole('region', { name }))
    expect(group.getAllByRole('listitem').map((item) => item.textContent)).toEqual(technologies)
  }
})
