import { clsx } from 'clsx'
import { Link, useInRouterContext } from 'react-router-dom'
import { Button95, ExternalLink, Pill, PixelIcon } from '@/components/win95'
import { FEATURED_PROJECT_IDS } from '@/features/projects/api/catalog'
import { useClock } from '@/hooks/useClock'
import { useT } from '@/i18n'
import type { MessageKey } from '@/i18n/messages'
import { PROFILE_LINKS, RESUME_DOWNLOAD_URL } from '@/lib/config'
import { pathForLocale } from '@/routes/paths'
import { useGithubUser } from '../hooks/useGithubUser'

const EXPLORE_SECTIONS: [string, MessageKey][] = [
  ['/projects', 'section.projects'],
  ['/experience', 'section.experience'],
  ['/stack', 'section.stack'],
  ['/resume', 'section.resume'],
]

const SKILL_KEYS: MessageKey[] = [
  'about.skill.web',
  'about.skill.backend',
  'about.skill.api',
  'about.skill.mobile',
  'about.skill.uiux',
  'about.skill.designsystems',
  'about.skill.git',
  'about.skill.patterns',
]

const BIRTH_DATE = new Date(2003, 3, 9) // 9 April 2003

/** About section — Roberto Amador's intro. (User-facing content.) */
export function AboutWindow() {
  const { t, locale } = useT()
  const inRouter = useInRouterContext()
  const { data: user, isPending, isError } = useGithubUser()
  const managuaTime = useClock({ timeZone: 'America/Managua' })

  const birthday = BIRTH_DATE.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <article className="flex flex-col gap-3 text-w95 leading-relaxed">
      <header className="flex items-center gap-3">
        <Avatar src={isError ? undefined : user?.avatar_url} pending={isPending} />
        <div>
          <h2 className="text-w95-lg font-bold">Roberto Amador</h2>
          <p className="opacity-80">{t('about.role')}</p>
        </div>
      </header>

      <p className="font-bold">{t('about.tagline')}</p>
      <p>{t('about.p1')}</p>
      <p>{t('about.p2')}</p>

      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5">
        <dt className="font-bold">{t('about.birthday')}:</dt>
        <dd>{birthday}</dd>
        <dt className="font-bold">{t('about.location')}:</dt>
        <dd>Managua, Nicaragua</dd>
        <dt className="font-bold">{t('about.localTime')}:</dt>
        <dd className="tabular-nums">{managuaTime}</dd>
      </dl>

      <ul className="flex flex-wrap gap-3">
        {PROFILE_LINKS.map((link) => (
          <li key={link.label}>
            <ExternalLink href={link.href} className="inline-flex items-center gap-1">
              {link.label}
              <PixelIcon name="external-link" />
            </ExternalLink>
          </li>
        ))}
      </ul>

      {/* Google Drive answers this URL with Content-Disposition: attachment,
          so this is a real download, not just a page open. */}
      <Button95
        href={RESUME_DOWNLOAD_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex w-fit items-center gap-1 self-start"
      >
        <PixelIcon name="download" />
        {t('about.downloadCv')}
      </Button95>

      <div>
        <h3 className="mb-1 font-bold">{t('about.skillsHeading')}</h3>
        <ul className="flex flex-wrap gap-1">
          {SKILL_KEYS.map((key) => (
            <Pill key={key}>{t(key)}</Pill>
          ))}
        </ul>
      </div>

      {inRouter && (
        <nav aria-label={t('about.exploreHeading')} className="flex flex-col gap-2">
          <div>
            <h3 className="mb-1 font-bold">{t('about.exploreHeading')}</h3>
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {EXPLORE_SECTIONS.map(([path, key]) => (
                <li key={path}>
                  <Link
                    to={pathForLocale(path, locale)}
                    className="focus-ring text-w95-titlebar underline"
                  >
                    {t(key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-bold">{t('about.featuredHeading')}</h3>
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {FEATURED_PROJECT_IDS.map((id) => (
                <li key={id}>
                  <Link
                    to={pathForLocale(`/projects/${id}`, locale)}
                    className="focus-ring text-w95-titlebar underline"
                  >
                    {id}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
    </article>
  )
}

function Avatar({ src, pending }: { src?: string; pending: boolean }) {
  return (
    <div className="bevel-sunken h-16 w-16 shrink-0 bg-w95-light p-0.5">
      {src ? (
        <img
          src={src}
          alt="Roberto Amador"
          width={60}
          height={60}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className={clsx('h-full w-full bg-w95-bg', pending && 'motion-safe:animate-pulse')}
        />
      )}
    </div>
  )
}
