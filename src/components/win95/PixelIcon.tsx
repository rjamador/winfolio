import { clsx } from 'clsx'
import { AlarmClock } from 'pixelarticons/react/AlarmClock'
import { ArrowLeft } from 'pixelarticons/react/ArrowLeft'
import { ArrowRight } from 'pixelarticons/react/ArrowRight'
import { Briefcase } from 'pixelarticons/react/Briefcase'
import { Clock } from 'pixelarticons/react/Clock'
import { Close } from 'pixelarticons/react/Close'
import { Download } from 'pixelarticons/react/Download'
import { ExternalLink } from 'pixelarticons/react/ExternalLink'
import { FileText } from 'pixelarticons/react/FileText'
import { Folder } from 'pixelarticons/react/Folder'
import { GitBranch } from 'pixelarticons/react/GitBranch'
import { Globe } from 'pixelarticons/react/Globe'
import { InfoBox } from 'pixelarticons/react/InfoBox'
import { Loader } from 'pixelarticons/react/Loader'
import { Menu } from 'pixelarticons/react/Menu'
import { Power } from 'pixelarticons/react/Power'
import { Reload } from 'pixelarticons/react/Reload'
import { Settings2 } from 'pixelarticons/react/Settings2'
import { SquareAlert } from 'pixelarticons/react/SquareAlert'
import { Star } from 'pixelarticons/react/Star'
import { Terminal } from 'pixelarticons/react/Terminal'
import { Trash } from 'pixelarticons/react/Trash'
import { User } from 'pixelarticons/react/User'
import { Volume3 } from 'pixelarticons/react/Volume3'
import { VolumeX } from 'pixelarticons/react/VolumeX'
import type { ComponentType, SVGProps } from 'react'

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

/** Semantic icon name → pixelarticons component (SVG, inherits currentColor). */
const ICONS: Record<string, IconComponent> = {
  user: User,
  folder: Folder,
  'laptop-code': Terminal,
  briefcase: Briefcase,
  clipboard: FileText,
  cog: Settings2,
  grid: Menu,
  star: Star,
  fork: GitBranch,
  'info-circle': InfoBox,
  'exclamation-triangle': SquareAlert,
  'octagon-times': Close,
  spinner: Loader,
  'external-link': ExternalLink,
  globe: Globe,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  reload: Reload,
  volume: Volume3,
  'volume-x': VolumeX,
  trash: Trash,
  alarm: AlarmClock,
  clock: Clock,
  power: Power,
  download: Download,
}

// Full-color art for icons that have one, at native small size. Only used up
// to RASTER_MAX_SIZE (title bar / taskbar / Start menu / the 24px shutdown
// MessageBox icon) — above that the vector glyph still applies, e.g. the
// Recycle Bin window's 32px trash icon, since it scales cleanly and the
// desktop already has a dedicated 32px asset there.
const RASTER_MAX_SIZE = 24
const RASTER_ICONS: Record<string, string> = {
  user: '/icons/user-16.png',
  folder: '/icons/folder-16.png',
  'laptop-code': '/icons/laptop-code-16.png',
  briefcase: '/icons/briefcase-16.png',
  clipboard: '/icons/clipboard-16.png',
  globe: '/icons/globe-16.png',
  trash: '/icons/trash-16.png',
  cog: '/icons/cog-16.png',
  grid: '/icons/grid-16.png',
  power: '/icons/power-16.png',
}

type PixelIconProps = {
  /** Semantic icon name (see ICONS registry). */
  name: string
  /** Width/height in px. */
  size?: number
  className?: string
  spin?: boolean
}

/**
 * A small icon: full-color raster art where available (title bar, taskbar,
 * Start menu sizes), otherwise a `pixelarticons` glyph (SVG, inherits the
 * current text color). Decorative by default (`aria-hidden`); pair it with
 * real text/labels.
 */
export function PixelIcon({ name, size = 16, className, spin = false }: PixelIconProps) {
  const raster = size <= RASTER_MAX_SIZE ? RASTER_ICONS[name] : undefined
  if (raster) {
    return (
      <img
        src={raster}
        alt=""
        aria-hidden
        width={size}
        height={size}
        className={clsx('inline-block shrink-0', className)}
        style={{ imageRendering: 'pixelated' }}
      />
    )
  }

  const Icon = ICONS[name] ?? InfoBox
  return (
    <Icon
      width={size}
      height={size}
      aria-hidden
      className={clsx('inline-block shrink-0', spin && 'motion-safe:animate-spin', className)}
    />
  )
}
