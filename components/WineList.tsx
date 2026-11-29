'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { WineCard } from '@/components/WineCard'
import { loadMoreWines, type WineListParams } from '@/app/(app)/wines/actions'
import type { Wine } from '@/lib/types/wine'

// The first page is server-rendered by /wines; "Load more" appends the next
// keyset page via a server action. The page keys this component on its
// search params and first page, so a new search/sort/filter (or a refresh
// that changed the first page) remounts it with fresh state.
export function WineList({
  initialWines,
  initialCursor,
  matchCount,
  params,
}: {
  initialWines: Wine[]
  initialCursor: string | null
  matchCount: number
  params: WineListParams
}) {
  const [wines, setWines] = useState(initialWines)
  const [cursor, setCursor] = useState(initialCursor)
  const [failed, setFailed] = useState(false)
  const [isPending, startTransition] = useTransition()

  function loadMore() {
    if (!cursor) return
    setFailed(false)
    startTransition(async () => {
      try {
        const page = await loadMoreWines(params, cursor)
        setWines((current) => {
          // Keyset paging shouldn't repeat rows, but guard anyway so a
          // duplicate can never produce clashing React keys.
          const seen = new Set(current.map((wine) => wine.id))
          return [...current, ...page.wines.filter((wine) => !seen.has(wine.id))]
        })
        setCursor(page.nextCursor)
      } catch {
        setFailed(true)
      }
    })
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {wines.map((wine) => (
          <WineCard key={wine.id} wine={wine} />
        ))}
      </div>

      {/* Only once there's more than one page — otherwise the header count says it all. */}
      {matchCount > initialWines.length && (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing {wines.length} of {Math.max(matchCount, wines.length)}
          </p>
          {/* A full last page still returns a cursor; the count says whether anything is left. */}
          {cursor && wines.length < matchCount && (
            <Button variant="outline" onClick={loadMore} disabled={isPending}>
              {isPending ? 'Loading…' : 'Load more'}
            </Button>
          )}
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
