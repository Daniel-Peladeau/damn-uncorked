import { toast } from 'sonner'

// Undo for deletes (#138): the delete is held for UNDO_WINDOW_MS before the
// server action runs, rather than soft-deleting. A soft delete would need a
// deleted_at filter in every query, view and RPC, and a deleted wine can't be
// restored by re-inserting because RLS won't let you insert the other
// person's cascaded review. If the tab closes inside the window nothing is
// deleted, which is the safe way to fail.
const UNDO_WINDOW_MS = 5000

type DeleteResult = { error: string | null }

interface ScheduleDeleteOptions {
  // Shown while the delete is pending, e.g. "Deleting review…"
  pendingMessage: string
  successMessage: string
  run: () => Promise<DeleteResult>
  onDone?: () => void
}

// Module scope, not component state: the timer must outlive the component
// that scheduled it (the dialog unmounts, the user may navigate away), and
// AppLayout's Toaster persists across client navigation.
export function scheduleDelete({ pendingMessage, successMessage, run, onDone }: ScheduleDeleteOptions): void {
  let cancelled = false

  // Our own timer, not the toast's: sonner pauses its countdown on hover, and
  // the delete shouldn't silently wait on where the pointer happens to be.
  const timer = setTimeout(async () => {
    if (cancelled) return
    toast.dismiss(toastId)
    try {
      const { error } = await run()
      if (error) {
        toast.error(error)
        return
      }
      toast.success(successMessage)
      onDone?.()
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }, UNDO_WINDOW_MS)

  const toastId = toast(pendingMessage, {
    duration: UNDO_WINDOW_MS,
    action: {
      label: 'Undo',
      onClick: () => {
        cancelled = true
        clearTimeout(timer)
        toast('Delete cancelled')
      },
    },
  })
}
