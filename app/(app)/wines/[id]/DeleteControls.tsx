'use client'

import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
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
import { deleteReview, deleteWine } from './actions'

// Confirming closes the dialog and starts the undo window; the delete itself
// runs when the window ends, and its result (or error) arrives as a toast.
export function DeleteReviewButton({ vintageId, reviewId }: { vintageId: string; reviewId: string }) {
  function handleConfirm() {
    scheduleDelete({
      pendingMessage: 'Deleting your review…',
      successMessage: 'Review deleted',
      run: () => deleteReview(vintageId, reviewId),
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this review?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes your rating and tasting notes for this wine. You&apos;ll have a few seconds to undo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} className={buttonVariants({ variant: 'destructive' })}>
            Delete Review
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DeleteWineButton({ vintageId, wineName }: { vintageId: string; wineName: string }) {
  const router = useRouter()

  function handleConfirm() {
    const winePath = `/wines/${vintageId}`
    scheduleDelete({
      pendingMessage: `Deleting ${wineName}…`,
      successMessage: 'Wine deleted',
      run: () => deleteWine(vintageId),
      // Only leave the page if it's the one that was deleted; the user may
      // have navigated elsewhere during the undo window.
      onDone: () => {
        if (window.location.pathname.startsWith(winePath)) router.replace('/wines')
      },
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className="gap-1.5">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete Wine
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {wineName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes this wine and every review of it, including the other person&apos;s. You&apos;ll have a few
            seconds to undo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} className={buttonVariants({ variant: 'destructive' })}>
            Delete Wine
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
