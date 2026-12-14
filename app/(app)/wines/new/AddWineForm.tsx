'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/PageHeader'
import { RatingFields } from '@/components/forms/RatingFields'
import { ReviewNotesFields } from '@/components/forms/ReviewNotesFields'
import { PurchaseFields } from '@/components/forms/PurchaseFields'
import { WineTypeField } from '@/components/forms/WineTypeField'
import { WineryLocationSearch } from '@/components/WineryLocationSearch'
import { ArrowLeft } from 'lucide-react'
import type { WantToTryEntry } from '@/lib/supabase/want-to-try'
import { createWineEntry, type AddWineFormState } from './actions'

const initialState: AddWineFormState = { error: null }

function SaveWineButton() {
  const { pending } = useFormStatus()

  return (
    <Button className="flex-1" type="submit" disabled={pending}>
      {pending ? 'Saving…' : 'Save Wine'}
    </Button>
  )
}

// `fromList` is set when the user came from "Tried it — review" on the Want
// to Try list (#141): its fields pre-fill the form, and its id rides along in
// a hidden field so the server action can clear the entry once the review
// is saved.
export function AddWineForm({ fromList }: { fromList: WantToTryEntry | null }) {
  const [state, formAction] = useActionState(createWineEntry, initialState)
  // Plain strings mirroring the (still uncontrolled) Region/Country inputs
  // below, kept only so WineryLocationSearch can combine them into its
  // Nominatim query as the user types — not used for the inputs' own value.
  const [region, setRegion] = useState(fromList?.region ?? '')
  const [country, setCountry] = useState(fromList?.country ?? '')

  return (
    <div className="space-y-8">
      {/* The TopBar breadcrumb covers this on desktop; on mobile it's the
          bigger tap target, so it stays there. */}
      <Button variant="ghost" className="md:hidden gap-2" asChild>
        <Link href={fromList ? '/want-to-try' : '/wines'}>
          <ArrowLeft className="h-4 w-4" />
          {fromList ? 'Back to Want to Try' : 'Back to Wines'}
        </Link>
      </Button>

      <PageHeader
        title="Add a New Wine"
        description={fromList ? 'From your Want to Try list' : "Log a wine you've recently enjoyed"}
      />

      <div className="max-w-2xl">
        <form action={formAction} className="space-y-6 rounded-lg border border-border bg-card p-8">
          {fromList && <input type="hidden" name="wantToTryId" value={fromList.id} />}
          {state.error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {state.error}
              {state.existingReviewHref && (
                <>
                  {' '}
                  <Link href={state.existingReviewHref} className="font-medium underline underline-offset-4">
                    Edit your review instead
                  </Link>
                </>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">Wine Name *</Label>
            <Input id="name" name="name" placeholder="e.g., Sauvignon Blanc" defaultValue={fromList?.wine_name} required />
          </div>

          <WineryLocationSearch region={region} country={country} initialWinery={fromList?.winery ?? undefined} />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="vintage">Vintage *</Label>
              <Input
                id="vintage"
                name="vintage"
                type="number"
                placeholder="2022"
                defaultValue={fromList?.vintage ?? undefined}
                required
              />
            </div>

            <WineTypeField defaultValue={fromList?.wine_type ?? undefined} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="region">Region *</Label>
              <Input
                id="region"
                name="region"
                placeholder="e.g., Marlborough"
                defaultValue={fromList?.region ?? undefined}
                required
                onChange={(e) => setRegion(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country *</Label>
              <Input
                id="country"
                name="country"
                placeholder="e.g., New Zealand"
                defaultValue={fromList?.country ?? undefined}
                required
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="grapes">Grapes (comma-separated) *</Label>
            <Input id="grapes" name="grapes" placeholder="e.g., Sauvignon Blanc, Semillon" required />
          </div>

          <div className="border-t border-border pt-6">
            <RatingFields />
          </div>

          <ReviewNotesFields />

          <PurchaseFields />

          <div className="flex gap-4 border-t border-border pt-6">
            <Button variant="outline" className="flex-1" asChild>
              <Link href={fromList ? '/want-to-try' : '/wines'}>Cancel</Link>
            </Button>
            <SaveWineButton />
          </div>
        </form>
      </div>
    </div>
  )
}
