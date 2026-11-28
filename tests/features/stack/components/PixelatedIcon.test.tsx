import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { PixelatedIcon } from '@/features/stack/components/PixelatedIcon'

function FakeIcon({ size }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" />
}

function DifferentIcon({ size }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" />
}

describe('PixelatedIcon', () => {
  it('renders a canvas without throwing (no canvas 2d in jsdom)', () => {
    const { container } = render(<PixelatedIcon Icon={FakeIcon} />)
    expect(container.querySelector('canvas')).toBeInTheDocument()
  })

  it('rasterizes a different icon even when the resolution stays the same', () => {
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          clearRect: vi.fn(),
          drawImage: vi.fn(),
        }) as unknown as CanvasRenderingContext2D,
    )
    const serialize = vi.spyOn(XMLSerializer.prototype, 'serializeToString')

    try {
      const { rerender } = render(<PixelatedIcon Icon={FakeIcon} />)
      expect(serialize).toHaveReturnedWith(expect.stringContaining('viewBox="0 0 24 24"'))
      serialize.mockClear()

      rerender(<PixelatedIcon Icon={DifferentIcon} />)
      expect(serialize).toHaveReturnedWith(expect.stringContaining('viewBox="0 0 16 16"'))
    } finally {
      context.mockRestore()
      serialize.mockRestore()
    }
  })
})
