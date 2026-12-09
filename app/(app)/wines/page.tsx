import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/PageHeader'
import { WineList } from '@/components/WineList'
import { SortControl } from '@/components/SortControl'
import { WineSearch } from '@/components/WineSearch'
import { FilterChips } from '@/components/FilterChips'
import { getCollectionSummary, getWinesForUser } from '@/lib/supabase/queries'
import { isSortOption } from '@/lib/types/sort'
import { hasActiveFilters, parseWineFilters, type WineFilterParams } from '@/lib/types/filters'
import { Plus, Wine } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'

export const metadata: Metadata = { title: 'Wines' }

interface WinesPageProps {
  searchParams: Promise<{ sort?: string; q?: string } & WineFilterParams>
}

export default async function WinesPage({ searchParams }: WinesPageProps) {
  const params = await searchParams
  const sort = params.sort
  // Next.js actually delivers a repeated URL param (e.g. a hand-crafted
  // ?q=a&q=b) as string[] at runtime, regardless of this type's `?string`
  // declaration — narrow defensively rather than let a non-string reach
  // the search query's .trim() call.
  const q = typeof params.q === 'string' ? params.q : undefined
  const sortBy = isSortOption(sort) ? sort : 'recent'
  const filters = parseWineFilters(params)
  const filtered = hasActiveFilters(filters)
  const [page, { totalCount, loggedTypes }] = await Promise.all([
    getWinesForUser({ sort: sortBy, search: q, filters }),
    getCollectionSummary(),
  ])
  const { wines, matchCount, nextCursor } = page
  // Canonical (already-parsed) values, so "Load more" asks for exactly the
  // list this page rendered.
  const listParams = {
    sort: sortBy,
    q,
    type: filters.types.length ? filters.types.join(',') : undefined,
    buy: filters.buyAgain ? '1' : undefined,
    status: filters.status ?? undefined,
  }
  const noun = (count: number) => (count === 1 ? 'wine' : 'wines')

  return (
    <div className="space-y-8">
      <PageHeader
        title="Your Wine Collection"
        description={
          q || filtered
            ? `${matchCount} matching ${noun(matchCount)}`
            : `${totalCount} ${noun(totalCount)} logged`
        }
        action={
          <div className="flex items-center gap-3">
            <SortControl currentSort={sortBy} />
            <Button size="lg" className="hidden gap-2 md:inline-flex" asChild>
              <Link href="/wines/new">
                <Plus className="h-4 w-4" />
                Add Wine
              </Link>
            </Button>
          </div>
        }
      />

      <div className="space-y-4">
        <WineSearch initialQuery={q ?? ''} />
        {totalCount > 0 && (
          <Suspense>
            <FilterChips filters={filters} loggedTypes={loggedTypes} />
          </Suspense>
        )}
      </div>

      {totalCount === 0 ? (
        <EmptyState
          icon={Wine}
          title="The cellar is empty"
          action={
            <Button className="gap-2" asChild>
              <Link href="/wines/new">
                <Plus className="h-4 w-4" />
                Add Wine
              </Link>
            </Button>
          }
        >
          Log the next bottle you open together and your collection starts here.
        </EmptyState>
      ) : wines.length === 0 ? (
        <p className="text-muted-foreground">
          {q ? <>No wines match &quot;{q}&quot;</> : 'No wines match'}
          {filtered ? (q ? ' with these filters.' : ' these filters.') : '.'}
        </p>
      ) : (
        <WineList
          key={JSON.stringify([listParams, wines.map((wine) => wine.id)])}
          initialWines={wines}
          initialCursor={nextCursor}
          matchCount={matchCount}
          params={listParams}
        />
      )}
    </div>
  )
}
