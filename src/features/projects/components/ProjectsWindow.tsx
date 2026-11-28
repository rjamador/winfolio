import { Link, useLocation } from 'react-router-dom'
import { Button95, ExternalLink, Pill, PixelIcon } from '@/components/win95'
import { useT } from '@/i18n'
import { parseRoute, pathForLocale } from '@/routes/paths'
import { useLocalizedNavigate } from '@/routes/useLocalizedNavigate'
import { FEATURED_PROJECT_IDS, PROJECT_PAGES, projectPage, projectSource } from '../api/catalog'
import { useProject, useProjects } from '../hooks/useProjects'

type ProjectsWindowProps = {
  /** When set, show this project's detail instead of the list (from the URL). */
  selectedId?: string | null
}

/** Projects section: a list of projects, or one project's detail (URL-driven). */
export function ProjectsWindow({ selectedId }: ProjectsWindowProps) {
  if (selectedId) return <ProjectDetail id={selectedId} />
  return <ProjectList />
}

function ProjectList() {
  const { locale } = parseRoute(useLocation().pathname)
  const { data } = useProjects()
  const entries =
    data ??
    PROJECT_PAGES.map(({ id, tech }) => ({
      id,
      featured: FEATURED_PROJECT_IDS.includes(id),
      language: tech[0],
      stars: undefined,
      forks: undefined,
    }))

  return (
    <ul className="flex flex-col gap-1 text-w95">
      {entries.map(({ id, featured, language, stars, forks }) => (
        <li key={id}>
          <Link
            to={pathForLocale(`/projects/${id}`, locale)}
            className="win95-row-hover focus-ring flex w-full items-center justify-between gap-2 px-2 py-1 text-left"
          >
            <span className="flex min-w-0 items-center gap-1 truncate">
              {featured && <PixelIcon name="star" />}
              {id}
            </span>
            <span className="flex shrink-0 items-center gap-2 tabular-nums opacity-80">
              {language && <span>{language}</span>}
              {stars !== undefined && (
                <span className="inline-flex items-center gap-0.5">
                  <PixelIcon name="star" /> {stars}
                </span>
              )}
              {forks !== undefined && (
                <span className="inline-flex items-center gap-0.5">
                  <PixelIcon name="fork" /> {forks}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ProjectDetail({ id }: { id: string }) {
  const navigate = useLocalizedNavigate()
  const { locale, t } = useT()
  const page = projectPage(id)
  const { data: project } = useProject(page?.id)
  if (!page) {
    return (
      <div className="flex flex-col gap-2 text-w95">
        <p>{t('projects.notFound')}</p>
        <Button95 onClick={() => navigate('/projects')}>{t('projects.backToProjects')}</Button95>
      </div>
    )
  }
  const demo = page.demo ?? project?.url
  const npm = page.npm ?? project?.npmUrl
  const tech = [...new Set([...page.tech, ...(project?.tech ?? [])])]

  return (
    <article className="flex flex-col gap-3 text-w95">
      <Button95 onClick={() => navigate('/projects')}>{t('projects.back')}</Button95>
      {project?.image && (
        <div className="bevel-sunken self-start bg-w95-light p-1">
          <img
            src={project.image}
            alt={`${page.id} logo`}
            loading="lazy"
            className="max-h-32 w-auto"
          />
        </div>
      )}
      <h2 className="text-w95-lg font-bold">{page.id}</h2>
      <p className="leading-relaxed">{page.description[locale]}</p>
      <p className="leading-relaxed">{page.detail[locale]}</p>
      {project && (
        <div className="flex flex-wrap items-center gap-3 tabular-nums opacity-80">
          <span>{project.year}</span>
          <span className="inline-flex items-center gap-1">
            <PixelIcon name="star" /> {project.stars} {t('projects.stars')}
          </span>
          <span className="inline-flex items-center gap-1">
            <PixelIcon name="fork" /> {project.forks} {t('projects.forks')}
          </span>
        </div>
      )}
      <ul className="flex flex-wrap gap-1">
        {tech.map((item) => (
          <Pill key={item}>{item}</Pill>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        {demo && <ExternalLink href={demo}>{t('projects.liveSite')}</ExternalLink>}
        <ExternalLink href={project?.repoUrl ?? projectSource(id)}>
          {t('projects.source')}
        </ExternalLink>
        {npm && <ExternalLink href={npm}>{t('projects.npm')}</ExternalLink>}
      </div>
    </article>
  )
}
