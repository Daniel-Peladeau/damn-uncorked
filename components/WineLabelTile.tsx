import { cn } from '@/lib/utils'
import type { WineType } from '@/lib/types/wine'
import { WINE_TYPE_STYLES } from './wine-type-styles'

// Stand-in for the label photo until uploads land (#41): same 3:4 frame, so a
// real <img className="object-cover"> can replace the contents without the
// card shifting. Decorative — the card states the vintage and type in text.
export function WineLabelTile({
  type,
  vintage,
  size = 'md',
  className,
}: {
  type: WineType
  vintage: number
  // lg is the wine page header's tile, the card's tile morphs into it (#139).
  size?: 'md' | 'lg'
  className?: string
}) {
  const { icon: Icon, className: colorClass } = WINE_TYPE_STYLES[type]
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex aspect-[3/4] shrink-0 flex-col items-center justify-center gap-1 rounded-md',
        size === 'lg' ? 'w-24 md:w-28' : 'w-20',
        colorClass,
        className
      )}
    >
      <Icon className={cn('opacity-80', size === 'lg' ? 'size-5' : 'size-4')} />
      <span className={cn('font-heading leading-none tabular-nums', size === 'lg' ? 'text-3xl' : 'text-2xl')}>
        {vintage}
      </span>
    </div>
  )
}
