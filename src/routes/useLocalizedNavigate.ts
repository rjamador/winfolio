import { useCallback } from 'react'
import { type NavigateOptions, useLocation, useNavigate } from 'react-router-dom'
import { parseRoute, pathForLocale } from './paths'

/** Keeps portfolio navigation within the language of the current URL. */
export function useLocalizedNavigate() {
  const { locale } = parseRoute(useLocation().pathname)
  const navigate = useNavigate()
  return useCallback(
    (pathname: string, options?: NavigateOptions) =>
      navigate(pathForLocale(pathname, locale), options),
    [locale, navigate],
  )
}
