import { Pill } from '@/components/win95'
import { useT } from '@/i18n'
import { EXPERIENCE } from './experience'

export function ExperienceWindow() {
  const { locale } = useT()
  const roles = EXPERIENCE[locale]

  return (
    <ol className="flex flex-col gap-4 text-w95 leading-relaxed">
      {roles.map((role) => (
        <li key={`${role.org}-${role.title}`} className="flex flex-col gap-1">
          <h2 className="text-w95-lg font-bold">{role.title}</h2>
          <p className="opacity-80">
            {role.period} · {role.org}
            {role.location ? ` · ${role.location}` : ''}
          </p>
          <ul className="list-disc pl-4">
            {role.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
          <ul className="mt-1 flex flex-wrap gap-1">
            {role.tech.map((tech) => (
              <Pill key={tech}>{tech}</Pill>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
