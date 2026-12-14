import Link from 'next/link'
import { ArrowRight, Bookmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { WineTypeBadge } from '@/components/WineTypeBadge'
import type { WantToTryListItem } from '@/lib/supabase/want-to-try'
import { RemoveEntryButton } from './RemoveEntryButton'

export function WantToTryList({ entries }: { entries: WantToTryListItem[] }) {
  if (entries.length === 0) {
    return (
      <EmptyState icon={Bookmark} title="Nothing on the list yet">
        Spotted something on a wine list or got a tip from a friend? Add it above so you remember to try it.
      </EmptyState>
    )
  }

  return (
    <ul className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id}>
          <WantToTryCard entry={entry} />
        </li>
      ))}
    </ul>
  )
}

function WantToTryCard({ entry }: { entry: WantToTryListItem }) {
  const subtitle = [entry.winery, entry.vintage, [entry.region, entry.country].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join(' · ')

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-medium text-foreground">{entry.wine_name}</h2>
          {entry.wine_type && <WineTypeBadge type={entry.wine_type} />}
        </div>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        {entry.note && <p className="text-sm text-foreground">{entry.note}</p>}
        <p className="text-xs text-muted-foreground">
          {entry.source && <>From {entry.source} · </>}
          Added by {entry.addedBy ?? 'someone'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <RemoveEntryButton id={entry.id} wineName={entry.wine_name} />
        <Button size="sm" className="gap-1.5" asChild>
          <Link href={`/wines/new?fromList=${entry.id}`}>
            Tried it — review
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  )
}
