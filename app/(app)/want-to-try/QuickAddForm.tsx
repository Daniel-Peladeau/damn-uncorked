'use client'

import { useActionState, useEffect, useTransition, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { WineTypeField } from '@/components/forms/WineTypeField'
import { WANT_TO_TRY_NOTE_MAX, WANT_TO_TRY_TEXT_MAX } from '@/lib/want-to-try/form'
import { addWantToTry, type WantToTryFormState } from './actions'

const initialState: WantToTryFormState = { error: null, addedCount: 0 }

// Name only by default; the rest sits behind "More details" so jotting a
// bottle down from a menu takes a few seconds.
export function QuickAddForm() {
  const [state, formAction] = useActionState(addWantToTry, initialState)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (state.addedCount > 0) toast.success('Added to Want to Try')
  }, [state.addedCount])

  // Submitted by hand rather than via <form action>, which resets every field
  // even when the action returns an error. Here the fields keep their text on
  // error and reset on success through the `key` below.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => formAction(formData))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border bg-card p-6">
      <div key={state.addedCount} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Wine Name *</Label>
          <div className="flex gap-2">
            <Input
              id="name"
              name="name"
              placeholder="e.g., Cloudy Bay Sauvignon Blanc"
              maxLength={WANT_TO_TRY_TEXT_MAX}
              required
              autoFocus={state.addedCount > 0}
            />
            <Button type="submit" disabled={pending} className="shrink-0 gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {pending ? 'Adding…' : 'Add'}
            </Button>
          </div>
        </div>

        <details className="group">
          <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
            More details (optional)
          </summary>
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="winery" label="Winery" placeholder="e.g., Cloudy Bay" />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vintage">Vintage</Label>
                  <Input id="vintage" name="vintage" type="number" placeholder="2023" />
                </div>
                <WineTypeField optional />
              </div>
              <TextField id="region" label="Region" placeholder="e.g., Marlborough" />
              <TextField id="country" label="Country" placeholder="e.g., New Zealand" />
            </div>
            <TextField id="source" label="Where you heard of it" placeholder="e.g., Wine list at Lucia's" />
            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Textarea id="note" name="note" rows={2} maxLength={WANT_TO_TRY_NOTE_MAX} />
            </div>
          </div>
        </details>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  )
}

function TextField({ id, label, placeholder }: { id: string; label: string; placeholder: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} placeholder={placeholder} maxLength={WANT_TO_TRY_TEXT_MAX} />
    </div>
  )
}
