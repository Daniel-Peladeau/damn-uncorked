import Link from 'next/link'
import { PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WineTypeBadge } from '@/components/WineTypeBadge'
import { formatRelativeTime } from '@/lib/format/relative-time'
import type { WaitingForReview as Waiting } from '@/lib/supabase/queries'

// Wines the other person has reviewed and you haven't (#142). Hidden when
// there are none, so it never sits on the dashboard as an empty card.
export function WaitingForReview({ waiting: { wines, hasMore } }: { waiting: Waiting }) {
  if (wines.length === 0) return null

  return (
    <section aria-labelledby="waiting-heading">
      <h2 id="waiting-heading" className="mb-6 text-2xl font-bold text-foreground">
        Waiting for your review
        <span className="ml-2 text-base font-normal text-muted-foreground">
          ({hasMore ? `${wines.length}+` : wines.length})
        </span>
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card px-6">
        {wines.map((wine) => (
          <li key={wine.vintageId} className="flex items-center justify-between gap-4 py-4">
            <Link
              href={`/wines/${wine.vintageId}`}
              className="min-w-0 rounded-md hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="truncate font-medium text-foreground">
                {wine.vintageYear ? `${wine.vintageYear} ` : ''}
                {wine.name}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <WineTypeBadge type={wine.type} />
                {wine.winery && <span className="truncate">{wine.winery}</span>}
                <span>
                  {wine.reviewerName}
                  {wine.overall !== null ? ` gave it ${wine.overall}/10` : ' reviewed it'}
                  {wine.reviewedAt && (
                    <>
                      {' · '}
                      <time dateTime={wine.reviewedAt}>{formatRelativeTime(wine.reviewedAt)}</time>
                    </>
                  )}
                </span>
              </div>
            </Link>
            <Button size="sm" variant="outline" className="shrink-0 gap-2" asChild>
              <Link href={`/wines/${wine.vintageId}/review`}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Review
                <span className="sr-only">
                  {' '}
                  {wine.vintageYear ? `${wine.vintageYear} ` : ''}
                  {wine.name}
                </span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
