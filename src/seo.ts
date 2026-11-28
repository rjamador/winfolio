import { PROJECT_PAGES, projectPage, projectSource } from './features/projects/api/catalog.ts'
import { type MessageKey, messages } from './i18n/messages.ts'
import { PROFILE_LINKS, SITE_URL } from './lib/config.ts'
import type { Locale } from './providers/settings.ts'
import { LOCALES, parseRoute, pathForLocale } from './routes/paths.ts'

const PERSON = 'Roberto Amador'
const ogLocales = { en: 'en_US', es: 'es_NI' }

const home = {
  path: '/',
  title: { en: 'Full-Stack Developer in Managua', es: 'Desarrollador full stack en Managua' },
  description: {
    en: 'Roberto Amador is a systems engineer and full-stack developer in Managua, Nicaragua. Explore his React, Go, and Bun work, open-source projects, and résumé.',
    es: 'Roberto Amador es ingeniero de sistemas y desarrollador full stack en Managua, Nicaragua. Conocé su trabajo con React, Go y Bun y consultá su currículo.',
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

export const indexablePaths = [
  home.path,
  ...sections.map(({ path }) => path),
  ...PROJECT_PAGES.map(({ id }) => `/projects/${id}`),
]

export function seoFor(pathname: string) {
  const { locale } = parseRoute(pathname)
  const path = pathForLocale(pathname, 'en').replace(/\/+$/, '') || '/'
  const section = sections.find((entry) => entry.path === path)
  const projectId = path.match(/^\/projects\/([^/]+)$/)?.[1]
  const project = projectId ? projectPage(projectId) : undefined
  const copy = messages[locale]
  const isProfile = path === '/' || path === '/about'
  const isPublic = section || project || path === '/'
  const canonical = isPublic ? SITE_URL + pathForLocale(path, locale) : null
  const utilityTitle =
    path === '/settings'
      ? copy['section.settings']
      : path === '/recycle-bin'
        ? copy['section.recycle-bin']
        : copy['notFound.title']
  const pageTitle =
    project?.id ??
    (section ? copy[section.label] : path === '/' ? home.title[locale] : utilityTitle)
  const breadcrumbs = [
    { label: locale === 'es' ? 'Inicio' : 'Home', href: pathForLocale('/', locale) },
  ]
  if (project) {
    breadcrumbs.push({ label: copy['section.projects'], href: pathForLocale('/projects', locale) })
  }
  if (canonical && path !== '/')
    breadcrumbs.push({ label: pageTitle, href: pathForLocale(path, locale) })

  return {
    path,
    locale,
    pageTitle,
    title: project
      ? `${pageTitle} — ${locale === 'es' ? 'Proyecto de' : 'Project by'} ${PERSON}`
      : `${PERSON} — ${pageTitle}`,
    description: canonical
      ? (project ?? section ?? home).description[locale]
      : copy['notFound.message'],
    canonical,
    alternates: canonical ? languageAlternates(path) : [],
    breadcrumbs,
    isProfile,
    project,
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
  const { locale, title, description, canonical, alternates, breadcrumbs, isProfile, project } =
    seoFor(pathname)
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
  const image = `${SITE_URL}/social/portfolio-${locale}.jpg`
  const imageAlt =
    locale === 'es'
      ? 'Roberto Amador, desarrollador full stack en Managua. Portafolio Winfolio.'
      : 'Roberto Amador, full-stack developer in Managua. Winfolio portfolio.'
  const personId = `${SITE_URL}/#person`
  const siteId = `${SITE_URL}/#website`
  const sourceId = project ? `${canonical}#source` : null
  const breadcrumbId = breadcrumbs.length > 1 ? `${canonical}#breadcrumbs` : null
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId,
        name: PERSON,
        jobTitle: messages[locale]['about.role'],
        url: `${SITE_URL}/`,
        description: messages[locale]['about.tagline'],
        knowsLanguage: LOCALES,
        sameAs: PROFILE_LINKS.map(({ href }) => href),
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        url: `${SITE_URL}/`,
        name: PERSON,
        alternateName: 'Winfolio',
        inLanguage: LOCALES,
        publisher: { '@id': personId },
      },
      {
        '@type': isProfile ? 'ProfilePage' : 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': siteId },
        about: { '@id': personId },
        mainEntity: sourceId ? { '@id': sourceId } : isProfile ? { '@id': personId } : undefined,
        breadcrumb: breadcrumbId ? { '@id': breadcrumbId } : undefined,
      },
      ...(project
        ? [
            {
              '@type': 'SoftwareSourceCode',
              '@id': sourceId,
              name: project.id,
              description,
              codeRepository: projectSource(project.id),
              programmingLanguage: project.tech[0],
            },
          ]
        : []),
      ...(breadcrumbId
        ? [
            {
              '@type': 'BreadcrumbList',
              '@id': breadcrumbId,
              itemListElement: breadcrumbs.map(({ label, href }, position) => ({
                '@type': 'ListItem',
                position: position + 1,
                name: label,
                item: SITE_URL + href,
              })),
            },
          ]
        : []),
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
    og('site_name', 'Winfolio'),
    og('title', title),
    og('description', description),
    og('url', canonical),
    og('locale', ogLocales[locale]),
    og('locale:alternate', ogLocales[otherLocale]),
    og('image', image),
    og('image:type', 'image/jpeg'),
    og('image:width', '1200'),
    og('image:height', '630'),
    og('image:alt', imageAlt),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', title),
    meta('twitter:description', description),
    meta('twitter:image', image),
    meta('twitter:image:alt', imageAlt),
    `<script ${tag} type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ')
}
