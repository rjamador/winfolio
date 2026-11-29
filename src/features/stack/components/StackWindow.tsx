import BunOriginal from 'devicons-react/icons/BunOriginal'
import CsharpOriginal from 'devicons-react/icons/CsharpOriginal'
import DotnetcoreOriginal from 'devicons-react/icons/DotnetcoreOriginal'
import FiberOriginal from 'devicons-react/icons/FiberOriginal'
import GoOriginal from 'devicons-react/icons/GoOriginal'
import MssqlOriginal from 'devicons-react/icons/MicrosoftsqlserverOriginal'
import PostgresqlOriginal from 'devicons-react/icons/PostgresqlOriginal'
import ReactOriginal from 'devicons-react/icons/ReactOriginal'
import TypescriptOriginal from 'devicons-react/icons/TypescriptOriginal'
import { type ComponentType, useId } from 'react'
import { useT } from '@/i18n'
import { PixelatedIcon } from './PixelatedIcon'
import { STACK_GROUPS } from './technologies'

type Technology = (typeof STACK_GROUPS)[number]['technologies'][number]

const ICONS: Record<Technology, ComponentType<{ size?: number }>> = {
  TypeScript: TypescriptOriginal,
  Go: GoOriginal,
  'C#': CsharpOriginal,
  React: ReactOriginal,
  Bun: BunOriginal,
  Fiber: FiberOriginal,
  '.NET Core': DotnetcoreOriginal,
  'SQL Server': MssqlOriginal,
  PostgreSQL: PostgresqlOriginal,
}

export function StackWindow() {
  const { t } = useT()
  const id = useId()

  return (
    <div className="space-y-3 text-w95">
      {STACK_GROUPS.map(({ title, technologies }) => (
        <section key={title} aria-labelledby={`${id}-${title}`}>
          <h2 id={`${id}-${title}`} className="mb-1 font-bold">
            {t(title)}
          </h2>
          <ul className="grid grid-cols-3 gap-2">
            {technologies.map((label) => (
              <li
                key={label}
                className="bevel-raised flex flex-col items-center gap-1 bg-w95-bg p-2 text-center"
              >
                <span aria-hidden>
                  <PixelatedIcon Icon={ICONS[label]} />
                </span>
                <span className="leading-tight">{label}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
