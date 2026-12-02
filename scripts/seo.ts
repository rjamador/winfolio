import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { LOCALES, pathForLocale } from '../src/routes/paths.ts'
import { escapeHtml, indexablePaths, languageAlternates, seoFor, seoHead } from '../src/seo.ts'
import { portfolioHtml } from './portfolio-html.ts'

const headBlock = /<!-- winfolio:seo -->[\s\S]*?<!-- \/winfolio:seo -->/
const utilityPaths = ['/settings', '/recycle-bin']
const pages = LOCALES.flatMap((locale) =>
  [...indexablePaths, ...utilityPaths].map((path) => pathForLocale(path, locale)),
).map((pathname) => ({
  pathname,
  fileName:
    pathname === '/'
      ? 'index.html'
      : pathname === '/es'
        ? 'es/index.html'
        : `${pathname.slice(1)}.html`,
}))
const htmlPaths = new Set(pages.map(({ fileName }) => `/${fileName}`))

function renderHtml(template: string, pathname: string, showNotFound = false) {
  const page = seoFor(pathname)
  if (!headBlock.test(template)) throw new Error('Missing Winfolio SEO block in index.html')
  const html = template
    .replace(/<html lang="[^"]*"/, `<html lang="${page.locale}"`)
    .replace(headBlock, () => seoHead(pathname))

  if (!page.canonical && !showNotFound) return html
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Missing empty Winfolio root in index.html')
  }

  return html.replace('<div id="root"></div>', () => `<div id="root">${portfolioHtml(page)}</div>`)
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
    config(_, { isPreview }) {
      // Production serves a finite set of HTML files. Keep Vite's SPA
      // fallback for source development only, so preview can exercise 404s.
      if (isPreview) return { appType: 'mpa' }
    },
    configurePreviewServer(server) {
      const notFound = resolve(server.config.root, server.config.build.outDir, '404.html')
      return () => {
        server.middlewares.use(async (request, response, next) => {
          if (request.method !== 'GET' && request.method !== 'HEAD') return next()
          const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
          // Vite has already mapped known clean URLs to their HTML filenames.
          if (htmlPaths.has(pathname)) return next()
          try {
            const body = await readFile(notFound)
            response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
            response.end(request.method === 'HEAD' ? undefined : body)
          } catch (error) {
            next(error)
          }
        })
      }
    },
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

        for (const { pathname, fileName } of pages) {
          if (pathname !== '/') {
            this.emitFile({ type: 'asset', fileName, source: renderHtml(template, pathname) })
          }
        }

        this.emitFile({
          type: 'asset',
          fileName: '404.html',
          source: renderHtml(template, '/404', true),
        })
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
      },
    },
  }
}
