import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { WineryMapLoader } from '@/components/WineryMapLoader'
import { WHOLE_WORLD } from '@/lib/map/view'
import { getWineriesInView, getWineryBounds } from '@/lib/supabase/wineries'

export const metadata: Metadata = { title: 'Winery Map' }

export default async function MapPage() {
  const [wineries, bounds] = await Promise.all([getWineriesInView(WHOLE_WORLD), getWineryBounds()])

  return (
    <div className="space-y-8">
      <PageHeader title="Winery Map" description="Explore your wineries geographically" />

      {bounds === null ? (
        <EmptyState
          icon={MapPin}
          title="No wineries on the map yet"
          action={
            <Button className="gap-2" asChild>
              <Link href="/wines/new">
                <Plus className="h-4 w-4" />
                Add Wine
              </Link>
            </Button>
          }
        >
          Each winery is placed automatically when you log a wine from it.
        </EmptyState>
      ) : (
        <WineryMapLoader wineries={wineries} bounds={bounds} />
      )}
    </div>
  )
}
