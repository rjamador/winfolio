import { clsx } from 'clsx'
import { Button95 } from '@/components/win95/Button95'
import { useT } from '@/i18n'

/** Startup surface shown while the desktop module loads. */
export function BootScreen({ onSkip }: { onSkip?: () => void }) {
  const { t } = useT()
  const iconSize = onSkip ? 96 : 32

  return (
    <div className="fixed inset-0 z-2000 grid place-items-center bg-w95-desktop p-4">
      <div
        className={clsx(
          'flex flex-col items-center gap-3 text-center',
          onSkip
            ? 'desktop-icon-legible text-w95-light'
            : 'bevel-raised min-w-52 bg-w95-bg px-6 py-4 text-w95-text',
        )}
      >
        <img
          src="/favicon-32x32.png"
          alt=""
          width={iconSize}
          height={iconSize}
          style={{ imageRendering: 'pixelated' }}
        />
        <p className={onSkip ? 'text-4xl' : 'text-lg'}>Winfolio</p>
        {onSkip && <p className="text-w95">Roberto Amador — Portfolio</p>}
        <p role="status" className="text-w95">
          {t('boot.starting')}
        </p>
        {onSkip && <Button95 onClick={onSkip}>{t('boot.skip')}</Button95>}
      </div>
    </div>
  )
}
