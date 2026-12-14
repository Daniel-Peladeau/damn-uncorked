'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { removeWantToTry, type RemoveWantToTryState } from './actions'

const initialState: RemoveWantToTryState = { error: null }

function RemoveSubmitButton() {
  const { pending } = useFormStatus()
  return (
    <AlertDialogAction type="submit" disabled={pending} className={buttonVariants({ variant: 'destructive' })}>
      {pending ? 'Removing…' : 'Remove'}
    </AlertDialogAction>
  )
}

export function RemoveEntryButton({ id, wineName }: { id: string; wineName: string }) {
  const [state, formAction] = useActionState(removeWantToTry.bind(null, id), initialState)

  return (
    <div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="sm">
            Remove
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {wineName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This takes it off the Want to Try list for both of you.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form action={formAction}>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <RemoveSubmitButton />
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
      {state.error && <p className="mt-2 text-sm text-destructive">{state.error}</p>}
    </div>
  )
}
