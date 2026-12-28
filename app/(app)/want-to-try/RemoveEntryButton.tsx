'use client'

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
import { scheduleDelete } from '@/lib/undoable-delete'
import { removeWantToTry } from './actions'

interface RemoveEntryButtonProps {
  id: string
  wineName: string
  onRemoved: () => void
}

export function RemoveEntryButton({ id, wineName, onRemoved }: RemoveEntryButtonProps) {
  function handleConfirm() {
    scheduleDelete({
      pendingMessage: `Removing ${wineName}…`,
      successMessage: 'Removed from Want to Try',
      run: () => removeWantToTry(id),
      onDone: onRemoved,
    })
  }

  return (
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
            This takes it off the Want to Try list for both of you. You&apos;ll have a few seconds to undo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} className={buttonVariants({ variant: 'destructive' })}>
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
