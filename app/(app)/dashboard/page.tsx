import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/PageHeader'
import { WineCard } from '@/components/WineCard'
import {
  getCollectionSummary,
  getRecentActivity,
  getValueInsights,
  getWaitingForReview,
  getWinesForUser,
} from '@/lib/supabase/queries'
import { Plus, Star } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { ValueInsights } from '@/components/ValueInsights'
import { WaitingForReview } from '@/components/WaitingForReview'
import { RecentActivity } from '@/components/RecentActivity'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function Dashboard() {
  const [{ wines: topCandidates }, summary, valueInsights, waiting, activity] = await Promise.all([
    getWinesForUser({ sort: 'rating', limit: 3 }),
    getCollectionSummary(),
    getValueInsights(),
    getWaitingForReview(),
    getRecentActivity(),
  ])

  // The rating sort puts vintages this user hasn't scored last, so dropping
  // unscored ones leaves the top three (or fewer) — an unrated bottle never
  // fills a "top" slot.
  const topWines = topCandidates.filter((w) => w.ratings.overall !== undefined)

  // null with no reviews yet — shown as "—" instead of "NaN/10".
  const averageRating =
    summary.myAverageOverall === null ? null : summary.myAverageOverall.toFixed(1)

  return (
    <div className="space-y-8">
      {/* Header with CTA */}
      <PageHeader
        title="Welcome back!"
        description="Here's a snapshot of your wine collection"
        action={
          <Button size="lg" className="hidden gap-2 md:inline-flex" asChild>
            <Link href="/wines/new">
              <Plus className="h-4 w-4" />
              Add Wine
            </Link>
          </Button>
        }
      />

      {/* The most actionable section first — renders nothing when caught up */}
      <WaitingForReview waiting={waiting} />

      {/* Top 3 Wines Section */}
      <div>
        <h2 className="mb-6 text-2xl font-bold text-foreground">
          Your Top Wines
        </h2>
        {topWines.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No rated wines yet"
            headingLevel="h3"
            action={
              <Button className="gap-2" asChild>
                <Link href="/wines/new">
                  <Plus className="h-4 w-4" />
                  Add Wine
                </Link>
              </Button>
            }
          >
            Your three highest-rated bottles show up here once you&apos;ve scored a wine.
          </EmptyState>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {topWines.map((wine) => (
              <WineCard key={wine.id} wine={wine} />
            ))}
          </div>
        )}
      </div>

      <RecentActivity events={activity} />

      {/* Value insights — renders nothing until there are enough priced reviews */}
      <ValueInsights insights={valueInsights} />

      {/* About Section */}
      <div className="rounded-lg border border-border bg-card p-8">
        <h2 className="mb-4 text-2xl font-bold text-foreground">
          About DamnUncorked
        </h2>
        <div className="space-y-4 text-muted-foreground">
          <p>
            Welcome to DamnUncorked, your personal wine logging and rating
            platform. Track your wine discoveries, rate your tasting
            experiences, and build your collection.
          </p>
          <p>
            Whether you&apos;re interested in whites, rosés, sparkling wines, or
            exploring other varieties, log every bottle and remember what you
            loved (or didn&apos;t).
          </p>
          <div className="pt-4">
            <Button variant="outline" asChild>
              <Link href="/about">Learn More</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="text-sm text-muted-foreground">Total Wines</div>
          <div className="mt-2 text-3xl font-bold text-foreground">
            {summary.totalCount}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="text-sm text-muted-foreground">Average Rating</div>
          <div className="mt-2 text-3xl font-bold text-foreground">
            {averageRating ? `${averageRating}/10` : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="text-sm text-muted-foreground">Would Buy Again</div>
          <div className="mt-2 text-3xl font-bold text-foreground">
            {summary.buyAgainCount}
          </div>
        </div>
      </div>
    </div>
  )
}
