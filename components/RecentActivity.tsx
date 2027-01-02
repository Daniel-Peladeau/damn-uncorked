import Link from 'next/link'
import { Activity, Pencil, Plus, Star, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { formatRelativeTime } from '@/lib/format/relative-time'
import type { ActivityEvent } from '@/lib/supabase/queries'

const ICONS: Record<ActivityEvent['kind'], LucideIcon> = { added: Plus, reviewed: Star, edited: Pencil }

function verbFor({ kind, isMe }: ActivityEvent): string {
  if (kind === 'added') return 'added'
  if (kind === 'reviewed') return 'reviewed'
  return isMe ? 'updated your review of' : 'updated their review of'
}

// The latest wines logged and reviews posted by any member (#142).
export function RecentActivity({ events }: { events: ActivityEvent[] }) {
  return (
    <section aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="mb-6 text-2xl font-bold text-foreground">
        Recent activity
      </h2>
      {events.length === 0 ? (
        <EmptyState icon={Activity} title="Nothing yet" headingLevel="h3">
          Wines you and other members log or review will show up here.
        </EmptyState>
      ) : (
        <ol className="divide-y divide-border rounded-lg border border-border bg-card px-6">
          {events.map((event) => {
            const Icon = ICONS[event.kind]
            return (
              <li
                key={`${event.kind}-${event.vintageId}-${event.occurredAt}`}
                className="flex items-center gap-4 py-3"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{event.actorName}</span> {verbFor(event)}{' '}
                  <Link
                    href={`/wines/${event.vintageId}`}
                    className="rounded-sm font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {event.vintageYear ? `${event.vintageYear} ` : ''}
                    {event.name}
                  </Link>
                </p>
                <time dateTime={event.occurredAt} className="shrink-0 text-sm text-muted-foreground">
                  {formatRelativeTime(event.occurredAt)}
                </time>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
