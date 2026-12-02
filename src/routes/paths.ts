import type { Locale } from '../providers/settings.ts'

export const LOCALES = ['en', 'es'] as const satisfies readonly Locale[]

export function parseRoute(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  const locale: Locale = segments[0] === 'es' ? 'es' : 'en'
  const offset = locale === 'es' ? 1 : 0
  return {
    locale,
    section: segments[offset] ?? null,
    id: segments[offset + 1] ?? null,
  }
}

export function pathForLocale(pathname: string, locale: Locale): string {
  const path = pathname.replace(/^\/es(?=\/|$)/, '') || '/'
  if (locale === 'es') return path === '/' ? '/es' : `/es${path}`
  return path
}
