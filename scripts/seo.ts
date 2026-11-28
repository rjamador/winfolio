import type { Plugin } from 'vite'
import { messages } from '../src/i18n/messages.ts'
import { LOCALES, pathForLocale } from '../src/routes/paths.ts'
import { escapeHtml, indexablePaths, languageAlternates, seoFor, seoHead } from '../src/seo.ts'

const headBlock = /<!-- winfolio:seo -->[\s\S]*?<!-- \/winfolio:seo -->/

function renderHtml(template: string, pathname: string) {
  const { locale, title, description, canonical } = seoFor(pathname)
  if (!headBlock.test(template)) throw new Error('Missing Winfolio SEO block in index.html')
  const html = template
    .replace(/<html lang="[^"]*"/, `<html lang="${locale}"`)
    .replace(headBlock, () => seoHead(pathname))

  if (!canonical) return html
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Missing empty Winfolio root in index.html')
  }

  const route = pathForLocale(pathname, 'en')
  const links = LOCALES.map(
    (lang) =>
      `<li><a href="${escapeHtml(pathForLocale(route, lang))}" hreflang="${lang}" lang="${lang}">${lang === 'en' ? 'English' : 'Español'}</a></li>`,
  ).join('')
  const preview = `<main class="mx-auto max-w-prose p-4">
    <h1 class="text-2xl font-bold">${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    ${route === '/' || route === '/about' ? `<p>${escapeHtml(messages[locale]['about.p1'])}</p>` : ''}
    <ul>${links}</ul>
  </main>`

  return html.replace('<div id="root"></div>', () => `<div id="root">${preview}</div>`)
}

function sitemap() {
  const urls = indexablePaths.flatMap((path) => {
    const alternates = languageAlternates(path)
    const links = alternates
      .map(
        ({ lang, href }) =>
          `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeHtml(href)}" />`,
      )
      .join('\n')

    return alternates
      .filter(({ lang }) => lang !== 'x-default')
      .map(({ href }) => `  <url>\n    <loc>${escapeHtml(href)}</loc>\n${links}\n  </url>`)
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}

export function localizedSeo(): Plugin {
  return {
    name: 'winfolio-localized-seo',
    transformIndexHtml(html, context) {
      if (!context.server) return html
      const { pathname } = new URL(context.originalUrl ?? context.path, 'http://localhost')
      return renderHtml(html, pathname)
    },
    generateBundle: {
      // Vite emits index.html from its own generateBundle hook.
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html']
        if (!index) return
        if (index.type !== 'asset' || typeof index.source !== 'string') {
          throw new Error('Expected built index.html as a text asset')
        }
        const template = index.source
        index.source = renderHtml(template, '/')

        for (const locale of LOCALES) {
          for (const path of indexablePaths) {
            const localizedPath = pathForLocale(path, locale)
            if (localizedPath === '/') continue
            const fileName = localizedPath.endsWith('/')
              ? `${localizedPath.slice(1)}index.html`
              : `${localizedPath.slice(1)}.html`
            this.emitFile({ type: 'asset', fileName, source: renderHtml(template, localizedPath) })
          }

          // Dynamic project detail and utility routes use the SPA shell.
          const fallback = pathForLocale('/_app', locale)
          this.emitFile({
            type: 'asset',
            fileName: `${fallback.slice(1)}.html`,
            source: renderHtml(template, fallback),
          })
        }

        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
      },
    },
  }
}
