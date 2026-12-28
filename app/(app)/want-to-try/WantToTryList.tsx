'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, Bookmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { WineTypeBadge } from '@/components/WineTypeBadge'
import type { WantToTryListItem, WantToTryPage } from '@/lib/supabase/want-to-try'
import { appendPage, removeEntry, replaceFirstPage } from '@/lib/want-to-try/pages'
import { loadMoreWantToTry } from './actions'
import { RemoveEntryButton } from './RemoveEntryButton'

// The first page is server-rendered; "Load more" appends the next ones. Adding or
// removing an entry sends a new first page, which is merged into what's loaded.
export function WantToTryList({ firstPage }: { firstPage: WantToTryPage }) {
  const [mergedPage, setMergedPage] = useState(firstPage)
  const [loaded, setLoaded] = useState(firstPage)
  const [failed, setFailed] = useState(false)
  const [isPending, startTransition] = useTransition()

  if (firstPage !== mergedPage) {
    setMergedPage(firstPage)
    setLoaded(replaceFirstPage(loaded, firstPage))
  }

  const { entries, nextCursor } = loaded

  function loadMore() {
    if (!nextCursor) return
    setFailed(false)
    startTransition(async () => {
      try {
        const page = await loadMoreWantToTry(nextCursor)
        setLoaded((current) => appendPage(current, nextCursor, page))
      } catch {
        setFailed(true)
      }
    })
  }

  if (entries.length === 0 && !nextCursor) {
    return (
      <EmptyState icon={Bookmark} title="Nothing on the list yet">
        Spotted something on a wine list or got a tip from a friend? Add it above so you remember to try it.
      </EmptyState>
    )
  }

  return (
    <div className="space-y-8">
      <ul className="space-y-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <WantToTryCard entry={entry} onRemoved={() => setLoaded((current) => removeEntry(current, entry.id))} />
          </li>
        ))}
      </ul>

      {nextCursor && (
        <div className="flex flex-col items-center gap-3">
          <Button variant="outline" onClick={loadMore} disabled={isPending}>
            {isPending ? 'Loading…' : 'Load more'}
          </Button>
          {failed && (
            <p className="text-sm text-destructive" role="alert">
              Couldn&apos;t load more wines. Try again.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function WantToTryCard({ entry, onRemoved }: { entry: WantToTryListItem; onRemoved: () => void }) {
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
        <RemoveEntryButton id={entry.id} wineName={entry.wine_name} onRemoved={onRemoved} />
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
