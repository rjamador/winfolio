import { EXPERIENCE } from '../src/features/experience/components/experience.ts'
import {
  FEATURED_PROJECT_IDS,
  PROJECT_PAGES,
  projectSource,
} from '../src/features/projects/api/catalog.ts'
import { STACK_GROUPS } from '../src/features/stack/components/technologies.ts'
import { type MessageKey, messages } from '../src/i18n/messages.ts'
import {
  OLD_PORTFOLIO_URL,
  PROFILE_LINKS,
  RESUME_DOWNLOAD_URL,
  RESUME_VIEW_URL,
} from '../src/lib/config.ts'
import { LOCALES, pathForLocale } from '../src/routes/paths.ts'
import { escapeHtml as html, type seoFor } from '../src/seo.ts'

const SECTIONS: [string, MessageKey][] = [
  ['/about', 'section.about'],
  ['/projects', 'section.projects'],
  ['/stack', 'section.stack'],
  ['/experience', 'section.experience'],
  ['/resume', 'section.resume'],
  ['/old-portfolio', 'section.old-portfolio'],
]

/** Decorative menu bar titles — the reading view has no menus to open. */
const MENUS = { en: ['File', 'Edit', 'View', 'Help'], es: ['Archivo', 'Edición', 'Ver', 'Ayuda'] }

const link = (href: string, label: string) => `<a href="${html(href)}">${html(label)}</a>`
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
const paragraph = (copy: string) => `<p>${html(copy)}</p>`
const section = (title: string, body: string) => `<section><h2>${html(title)}</h2>${body}</section>`
const button = (href: string, label: string, attributes = '') =>
  `<a class="reader-button" ${attributes} href="${html(href)}">${html(label)}</a>`
const buttons = (items: string[]) =>
  `<ul class="reader-buttons">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`

export function portfolioHtml(page: ReturnType<typeof seoFor>): string {
  const { path, locale, pageTitle, description, project, breadcrumbs, canonical } = page
  const copy = messages[locale]
  const es = locale === 'es'
  const local = (path: string, label: string) => link(pathForLocale(path, locale), label)
  const heading = path === '/' ? 'Roberto Amador' : pageTitle
  const nav = buttons(SECTIONS.map(([href, key]) => button(pathForLocale(href, locale), copy[key])))
  const languages = buttons(
    LOCALES.map((lang) => {
      const href = pathForLocale(canonical ? path : '/', lang)
      const label = lang === 'es' ? 'Español' : 'English'
      return button(href, label, `hreflang="${lang}" lang="${lang}"`)
    }),
  )
  const trail =
    breadcrumbs.length > 1
      ? `<nav aria-label="${es ? 'Ruta de navegación' : 'Breadcrumb'}"><ol>${breadcrumbs
          .map(({ href, label }, index) =>
            index === breadcrumbs.length - 1
              ? `<li aria-current="page">${html(label)}</li>`
              : `<li>${link(href, label)}</li>`,
          )
          .join('')}</ol></nav>`
      : ''
  const featuredLinks = list(
    PROJECT_PAGES.filter(({ id }) => FEATURED_PROJECT_IDS.includes(id)).map(
      ({ id, description }) => `${local(`/projects/${id}`, id)}${paragraph(description[locale])}`,
    ),
  )
  const profileLinks = buttons(PROFILE_LINKS.map(({ href, label }) => button(href, label)))
  const resumeLinks = list([
    link(RESUME_VIEW_URL, es ? 'Consultar currículo en PDF' : 'View résumé as a PDF'),
    link(RESUME_DOWNLOAD_URL, copy['about.downloadCv']),
  ])
  const roles = EXPERIENCE[locale]

  let content = ''
  if (project) {
    const links = [
      link(projectSource(project.id), es ? 'Código fuente en GitHub' : 'Source code on GitHub'),
    ]
    if (project.demo) links.push(link(project.demo, es ? 'Abrir la demo' : 'Open the demo'))
    if (project.npm)
      links.push(link(project.npm, es ? 'Ver paquete en npm' : 'View package on npm'))
    content = [
      paragraph(project.detail[locale]),
      section(es ? 'Tecnologías' : 'Technologies', list(project.tech.map(html))),
      section(es ? 'Código y demo' : 'Code and demo', list(links)),
      paragraph(es ? 'Más proyectos de Roberto Amador' : 'More projects by Roberto Amador'),
      local('/projects', copy['section.projects']),
    ].join('')
  } else if (path === '/') {
    content = [
      section(es ? 'Proyectos destacados' : 'Featured projects', featuredLinks),
      section(
        copy['section.experience'],
        list(
          roles.map(({ org, title, period }) => `${html(title)} · ${html(org)} · ${html(period)}`),
        ) + local('/experience', es ? 'Ver experiencia profesional' : 'View work experience'),
      ),
      section(copy['section.resume'], resumeLinks),
    ].join('')
  } else if (path === '/about') {
    content = paragraph(copy['about.p1']) + paragraph(copy['about.p2']) + resumeLinks
  } else if (path === '/experience') {
    content = roles
      .map(({ org, title, period, location, bullets, tech }) =>
        section(
          `${title} · ${org}`,
          paragraph(location ? `${period} · ${location}` : period) +
            list(bullets.map(html)) +
            paragraph(tech.join(' · ')),
        ),
      )
      .join('')
  } else if (path === '/projects') {
    content = PROJECT_PAGES.map(({ id, description, tech }) =>
      section(
        id,
        paragraph(description[locale]) +
          paragraph(tech.join(' · ')) +
          local(`/projects/${id}`, es ? `Ver proyecto ${id}` : `View the ${id} project`),
      ),
    ).join('')
  } else if (path === '/stack') {
    content =
      STACK_GROUPS.map(({ title, technologies }) =>
        section(copy[title], list(technologies.map(html))),
      ).join('') +
      section(
        es ? 'Proyectos que usan estas tecnologías' : 'Projects using these technologies',
        featuredLinks,
      )
  } else if (path === '/resume') {
    content =
      resumeLinks +
      section(
        copy['section.experience'],
        list(roles.map(({ org, title }) => html(`${title} · ${org}`))),
      )
  } else if (path === '/old-portfolio') {
    content = list([
      link(OLD_PORTFOLIO_URL, copy['oldPortfolio.openExternal']),
      local(
        '/projects/old-portfolio',
        es ? 'Ver el proyecto y su código' : 'View the project and its source',
      ),
    ])
  }

  const menus = MENUS[locale]
    .map((item) => `<span><u>${item.slice(0, 1)}</u>${html(item.slice(1))}</span>`)
    .join('')
  const openDesktop = canonical
    ? `<a class="reader-button" data-open-desktop href="${html(pathForLocale(path, locale))}">${es ? 'Abrir escritorio Winfolio' : 'Open the Winfolio desktop'}</a>`
    : ''

  return `<div class="reader">
  <div class="reader-window">
    <div class="reader-titlebar">
      <img src="/icons/clipboard-16.png" alt="" width="16" height="16" />
      <span class="reader-name">${html(heading)} — Winfolio</span>
      <span class="reader-controls" aria-hidden="true"><span>_</span><span>□</span><span>✕</span></span>
    </div>
    <div class="reader-menubar" aria-hidden="true">${menus}</div>
    <div class="reader-toolbar">
      ${openDesktop}
      <nav class="reader-languages" aria-label="${es ? 'Idiomas' : 'Languages'}">${languages}</nav>
    </div>
    <nav class="reader-sections" aria-label="${es ? 'Secciones del portafolio' : 'Portfolio sections'}">${nav}</nav>
    <main class="portfolio-document win95-scroll">
      ${trail}
      <h1>${html(heading)}</h1>
      ${path === '/' ? `<p class="reader-lead">${html(pageTitle)}</p>` : ''}
      ${paragraph(description)}
      ${content}
      ${profileLinks}
    </main>
    <div class="reader-statusbar">
      <span>${html(copy['about.role'])} · Managua, Nicaragua</span>
      <span>ramador.dev</span>
    </div>
  </div>
</div>`
}
