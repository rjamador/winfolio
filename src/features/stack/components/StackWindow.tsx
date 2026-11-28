import AngularMaterialOriginal from 'devicons-react/icons/AngularmaterialOriginal'
import AngularOriginal from 'devicons-react/icons/AngularOriginal'
import DartOriginal from 'devicons-react/icons/DartOriginal'
import DotnetcoreOriginal from 'devicons-react/icons/DotNetPlain'
import FlutterOriginal from 'devicons-react/icons/FlutterOriginal'
import GoOriginal from 'devicons-react/icons/GoOriginal'
import MssqlOriginal from 'devicons-react/icons/MicrosoftsqlserverOriginal'
import PostgresqlOriginal from 'devicons-react/icons/PostgresqlOriginal'
import ReactOriginal from 'devicons-react/icons/ReactOriginal'
import RxjsOriginal from 'devicons-react/icons/RxjsOriginal'
import TailwindcssOriginal from 'devicons-react/icons/TailwindcssOriginal'
import TypescriptOriginal from 'devicons-react/icons/TypescriptOriginal'
import type { ComponentType } from 'react'
import { PixelatedIcon } from './PixelatedIcon'
import { TECHNOLOGIES } from './technologies'

type IconComponent = ComponentType<{ size?: number }>

const ICONS: Record<(typeof TECHNOLOGIES)[number], IconComponent> = {
  React: ReactOriginal,
  Angular: AngularOriginal,
  'Angular Material': AngularMaterialOriginal,
  TypeScript: TypescriptOriginal,
  RxJS: RxjsOriginal,
  'Tailwind CSS': TailwindcssOriginal,
  '.NET': DotnetcoreOriginal,
  'SQL Server': MssqlOriginal,
  PostgreSQL: PostgresqlOriginal,
  Go: GoOriginal,
  Dart: DartOriginal,
  Flutter: FlutterOriginal,
}

/** Tech stack: a grid of logo tiles. (User-facing content.) */
export function StackWindow() {
  return (
    <ul className="grid grid-cols-3 gap-2 text-w95 sm:grid-cols-4">
      {TECHNOLOGIES.map((label) => (
        <li
          key={label}
          className="bevel-raised flex flex-col items-center gap-1 bg-w95-bg p-2 text-center"
        >
          <span aria-hidden>
            <PixelatedIcon Icon={ICONS[label]} size={36} resolution={18} />
          </span>
          <span className="leading-tight">{label}</span>
        </li>
      ))}
    </ul>
  )
}
