import { Button95 } from '@/components/win95/Button95'
import { useT } from '@/i18n'

/** Startup surface shown while the desktop module loads. */
export function BootScreen({ onSkip }: { onSkip: () => void }) {
  const { t } = useT()
  return (
    <div className="desktop-icon-legible fixed inset-0 z-2000 flex flex-col items-center justify-center gap-3 bg-w95-desktop">
      <img
        src="/favicon-32x32.png"
        alt=""
        width={96}
        height={96}
        style={{ imageRendering: 'pixelated' }}
      />
      <p className="text-4xl text-w95-light">Winfolio</p>
      <p className="text-w95 text-w95-light">Roberto Amador — Portfolio</p>
      <p role="status" className="text-w95 text-w95-light">
        {t('boot.starting')}
      </p>
      <Button95 onClick={onSkip}>{t('boot.skip')}</Button95>
    </div>
  )
}
