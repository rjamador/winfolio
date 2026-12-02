import { indexablePaths, seoFor, seoHead } from '@/seo'
import { portfolioHtml } from '../scripts/portfolio-html'

describe('portfolio SEO', () => {
  it('gives published project pages their own bilingual URLs and source metadata', () => {
    const document = new DOMParser().parseFromString(
      seoHead('/es/projects/oceanic-ui'),
      'text/html',
    )
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://www.ramador.dev/es/projects/oceanic-ui',
    )
    expect(document.querySelector('link[hreflang="en"]')?.getAttribute('href')).toBe(
      'https://www.ramador.dev/projects/oceanic-ui',
    )
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      'https://www.ramador.dev/social/portfolio-es.jpg',
    )
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain(
      '"codeRepository":"https://github.com/rjamador/oceanic-ui"',
    )
    expect(indexablePaths).toContain('/projects/oceanic-ui')
  })

  it.each(['/es/settings', '/recycle-bin', '/es/projects/not-published', '/not-found'])(
    'keeps %s out of the index',
    (path) => {
      expect(seoFor(path).canonical).toBeNull()
      expect(seoHead(path)).toContain('content="noindex, follow"')
    },
  )

  it('uses clean /es without a trailing slash for Spanish home canonical and hreflang', () => {
    const document = new DOMParser().parseFromString(seoHead('/es'), 'text/html')
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://www.ramador.dev/es',
    )
    expect(document.querySelector('link[hreflang="es"]')?.getAttribute('href')).toBe(
      'https://www.ramador.dev/es',
    )
    expect(document.querySelector('link[hreflang="en"]')?.getAttribute('href')).toBe(
      'https://www.ramador.dev/',
    )
  })

  it('links to project pages from localized HTML before JavaScript runs', () => {
    const homepage = new DOMParser().parseFromString(portfolioHtml(seoFor('/es')), 'text/html')
    // Scoped to the page itself: the window chrome links to every section too.
    const page = homepage.querySelector('.portfolio-document')
    expect(homepage.querySelector('h1')?.textContent).toBe('Roberto Amador')
    expect(page?.querySelector('a[href="/es/projects/oceanic-ui"]')?.textContent).toBe('oceanic-ui')
    expect(page?.querySelector('a[href="/es/experience"]')?.textContent).toBe(
      'Ver experiencia profesional',
    )

    const project = new DOMParser().parseFromString(
      portfolioHtml(seoFor('/es/projects/GymCheck')),
      'text/html',
    )
    expect(project.body.textContent).toContain('membresías')
    expect(project.querySelector('a[href="https://github.com/rjamador/GymCheck"]')).not.toBeNull()
  })
})
