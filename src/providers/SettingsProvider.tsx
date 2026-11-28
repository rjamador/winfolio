import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import {
  type Locale,
  loadSettings,
  SettingsContext,
  saveSettings,
  TEXT_SCALE,
  type TextSize,
} from './settings'

/**
 * Holds the user's prefs (desktop color, text size, language), persists them,
 * and applies them to the document root:
 *  - `--w95-desktop`    → background color
 *  - `--w95-font-scale` → multiplier for the scalable text tokens
 *  - `lang` attribute   → current locale
 */
export function SettingsProvider({
  children,
  routeLocale,
  onLocaleChange,
}: {
  children: React.ReactNode
  routeLocale?: Locale
  onLocaleChange?: (locale: Locale) => void
}) {
  const [settings, setSettings] = useState(loadSettings)
  const locale = routeLocale ?? settings.locale

  // Apply prefs to the document root before paint so there's no flash of the
  // previous color/size (the color picker updates this live as it's dragged).
  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--w95-desktop', settings.bgColor)
    root.style.setProperty('--w95-font-scale', String(TEXT_SCALE[settings.textSize]))
    root.lang = locale
  }, [locale, settings])

  // Persist off the critical path — no need to block paint on localStorage I/O
  // (and the color picker fires this on every drag tick).
  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const setBgColor = useCallback((bgColor: string) => setSettings((s) => ({ ...s, bgColor })), [])
  const setTextSize = useCallback(
    (textSize: TextSize) => setSettings((s) => ({ ...s, textSize })),
    [],
  )
  const setLocale = useCallback(
    (locale: Locale) => {
      setSettings((s) => ({ ...s, locale }))
      onLocaleChange?.(locale)
    },
    [onLocaleChange],
  )

  return (
    <SettingsContext.Provider
      value={{
        bgColor: settings.bgColor,
        textSize: settings.textSize,
        locale,
        setBgColor,
        setTextSize,
        setLocale,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}
