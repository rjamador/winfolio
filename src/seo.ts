import { type MessageKey, messages } from './i18n/messages.ts'
import type { Locale } from './providers/settings.ts'
import { LOCALES, parseRoute, pathForLocale } from './routes/paths.ts'

export const SITE_URL = 'https://www.ramador.dev'
const PERSON = 'Roberto Amador'
const IMAGE = `${SITE_URL}/apple-touch-icon-256x256.png`
const ogLocales = { en: 'en_US', es: 'es_NI' }

const home = {
  path: '/',
  title: { en: 'Portfolio', es: 'Portafolio' },
  description: {
    en: 'Roberto Amador is a systems engineer and full-stack developer. Explore his projects, technologies, and experience in a Windows 95–styled portfolio.',
    es: 'Roberto Amador es ingeniero de sistemas y desarrollador full stack. Explora sus proyectos, tecnologías y experiencia en un portafolio al estilo de Windows 95.',
  },
}

const sections: {
  path: string
  label: MessageKey
  description: Record<Locale, string>
}[] = [
  {
    path: '/about',
    label: 'section.about',
    description: {
      en: 'Meet Roberto Amador, a systems engineer who builds web interfaces, design systems, and backends.',
      es: 'Conoce a Roberto Amador, ingeniero de sistemas que desarrolla interfaces web, sistemas de diseño y servicios backend.',
    },
  },
  {
    path: '/projects',
    label: 'section.projects',
    description: {
      en: 'Explore software projects by Roberto Amador, including web applications and open-source libraries.',
      es: 'Explora los proyectos de software de Roberto Amador, entre ellos aplicaciones web y bibliotecas de código abierto.',
    },
  },
  {
    path: '/stack',
    label: 'section.stack',
    description: {
      en: 'Discover the languages, frameworks, and tools Roberto Amador uses for full-stack development.',
      es: 'Descubre los lenguajes, frameworks y herramientas que Roberto Amador usa para el desarrollo full stack.',
    },
  },
  {
    path: '/experience',
    label: 'section.experience',
    description: {
      en: 'Read about Roberto Amador’s professional experience building software and web applications.',
      es: 'Conoce la experiencia profesional de Roberto Amador desarrollando software y aplicaciones web.',
    },
  },
  {
    path: '/resume',
    label: 'section.resume',
    description: {
      en: 'View and download the résumé of Roberto Amador, systems engineer and full-stack developer.',
      es: 'Consulta y descarga el currículo de Roberto Amador, ingeniero de sistemas y desarrollador full stack.',
    },
  },
  {
    path: '/old-portfolio',
    label: 'section.old-portfolio',
    description: {
      en: 'Browse an earlier version of Roberto Amador’s developer portfolio.',
      es: 'Explora una versión anterior del portafolio de desarrollo de Roberto Amador.',
    },
  },
]

export const indexablePaths = [home.path, ...sections.map(({ path }) => path)]

export function seoFor(pathname: string) {
  const { locale } = parseRoute(pathname)
  const path = pathForLocale(pathname, 'en').replace(/\/+$/, '') || '/'
  const section = sections.find((entry) => entry.path === path)
  const copy = messages[locale]
  const pageTitle = section ? copy[section.label] : home.title[locale]
  const canonical = section || path === '/' ? SITE_URL + pathForLocale(path, locale) : null

  return {
    locale,
    title: `${PERSON} — ${pageTitle}`,
    description: (section ?? home).description[locale],
    canonical,
    alternates: canonical ? languageAlternates(path) : [],
  }
}

export function languageAlternates(path: string) {
  const english = SITE_URL + pathForLocale(path, 'en')
  return [
    ...LOCALES.map((lang) => ({ lang, href: SITE_URL + pathForLocale(path, lang) })),
    { lang: 'x-default', href: english },
  ]
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function seoHead(pathname: string): string {
  const { locale, title, description, canonical, alternates } = seoFor(pathname)
  const tag = 'data-winfolio-seo'
  const meta = (key: string, content: string, attr = 'name') =>
    `<meta ${tag} ${attr}="${key}" content="${escapeHtml(content)}" />`
  const tags = [
    `<title ${tag}>${escapeHtml(title)}</title>`,
    meta('description', description),
    meta('robots', canonical ? 'index, follow, max-image-preview:large' : 'noindex, follow'),
  ]
  if (!canonical) return tags.join('\n  ')

  const og = (key: string, value: string) => meta(`og:${key}`, value, 'property')
  const otherLocale = locale === 'en' ? 'es' : 'en'
  const imageAlt =
    locale === 'es' ? 'Icono de Winfolio 95 en pixel art' : 'Winfolio 95 pixel-art icon'
  const personId = `${SITE_URL}/#person`
  const siteId = `${SITE_URL}/#website`
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId,
        name: PERSON,
        jobTitle: messages[locale]['about.role'],
        url: `${SITE_URL}/`,
        sameAs: [
          'https://github.com/rjamador',
          'https://www.linkedin.com/in/roberto-amador-1590a629b/',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        url: `${SITE_URL}/`,
        name: 'Winfolio 95',
        inLanguage: LOCALES,
        publisher: { '@id': personId },
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': siteId },
        about: { '@id': personId },
      },
    ],
  }

  return [
    ...tags,
    `<link ${tag} rel="canonical" href="${escapeHtml(canonical)}" />`,
    ...alternates.map(
      ({ lang, href }) =>
        `<link ${tag} rel="alternate" hreflang="${lang}" href="${escapeHtml(href)}" />`,
    ),
    og('type', 'website'),
    og('site_name', 'Winfolio 95'),
    og('title', title),
    og('description', description),
    og('url', canonical),
    og('locale', ogLocales[locale]),
    og('locale:alternate', ogLocales[otherLocale]),
    og('image', IMAGE),
    og('image:width', '256'),
    og('image:height', '256'),
    og('image:alt', imageAlt),
    meta('twitter:card', 'summary'),
    meta('twitter:title', title),
    meta('twitter:description', description),
    meta('twitter:image', IMAGE),
    meta('twitter:image:alt', imageAlt),
    `<script ${tag} type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ')
}
