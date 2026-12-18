'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { logError } from '@/lib/log'
import { isUuid } from '@/lib/want-to-try/form'

export type DeleteActionState = {
  error: string | null
}

// Shown to the user for any database failure — the real error is logged
// server-side via console.error instead of being sent to the client.
const GENERIC_DELETE_ERROR = 'Something went wrong. Please try again.'

// Called directly (not through a form) once the undo window in
// lib/undoable-delete.ts has passed (#138). The ids are ordinary server
// action arguments, so ownership is enforced below and by RLS, never assumed.
export async function deleteReview(vintageId: string, reviewId: string): Promise<DeleteActionState> {
  // Both ids are caller-supplied and vintageId feeds revalidatePath below.
  if (!isUuid(vintageId) || !isUuid(reviewId)) return { error: GENERIC_DELETE_ERROR }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be signed in to delete a review.' }
  }

  // Scoped to both the review id and the caller's own user_id — RLS already
  // prevents deleting another user's review, but scoping the query the same
  // way makes that intent explicit here rather than relying solely on the
  // policy to catch a mistake. `.select('id')` on the delete lets us tell a
  // genuine deletion apart from a silent zero-row no-op (a row an RLS policy
  // filtered out returns success with no error, not a thrown error).
  const { data: deleted, error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', user.id)
    .select('id')

  if (error) {
    logError('Failed to delete review', error, { reviewId })
    return { error: GENERIC_DELETE_ERROR }
  }

  if (!deleted || deleted.length === 0) {
    logError('Delete review matched no rows (already deleted, or not owned by the caller)', undefined, { reviewId })
    return { error: GENERIC_DELETE_ERROR }
  }

  // Stays on the wine detail page — revalidate it so the deleted review
  // disappears and the "add your review" prompt reappears without a full
  // reload. Also revalidate /wines and /dashboard: both derive this user's
  // rating badge/average from the same review row (see getWinesForUser/getCollectionSummary in
  // lib/supabase/queries.ts), so either page could otherwise show a stale
  // rating for a review that no longer exists.
  revalidatePath(`/wines/${vintageId}`)
  revalidatePath('/wines')
  revalidatePath('/dashboard')
  return { error: null }
}

// Called directly once the undo window has passed (#138). Deletes the
// wine_vintages row itself; reviews_wine_vintage_id_fkey is ON DELETE
// CASCADE, so both users' reviews for it are removed automatically. The
// parent `wines`/`wineries` rows are untouched (a wine can have other
// vintages, and a winery can have other wines). It returns rather than
// redirecting: the call lands seconds after the click, and the user may have
// moved on — the client navigates to /wines only if they're still here.
//
// NOTE for #41 (label photo upload via Supabase Storage): label_image_url is
// currently always a hotlinked external URL (Open Food Facts, see
// lib/wine-photo.ts) — nothing in this codebase writes to Supabase Storage
// yet, so there's no Storage object to clean up here today. Once #41 adds
// Storage-backed uploads, this action will need a best-effort
// supabase.storage.from(...).remove(...) call alongside the row delete, or
// deleted vintages will leak orphaned Storage objects.
export async function deleteWine(vintageId: string): Promise<DeleteActionState> {
  if (!isUuid(vintageId)) return { error: GENERIC_DELETE_ERROR }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be signed in to delete a wine.' }
  }

  // Scoped to created_by as well as the id, same reasoning as deleteReview:
  // the RLS policy is what actually enforces "only whoever logged it", but
  // the query states that intent too. `.select('id')` distinguishes a real
  // deletion from a silent zero-row no-op (RLS-filtered rows return success).
  const { data: deleted, error } = await supabase
    .from('wine_vintages')
    .delete()
    .eq('id', vintageId)
    .eq('created_by', user.id)
    .select('id')

  if (error) {
    logError('Failed to delete wine vintage', error, { vintageId })
    return { error: GENERIC_DELETE_ERROR }
  }

  if (!deleted || deleted.length === 0) {
    logError('Delete wine vintage matched no rows (already deleted, or not logged by the caller)', undefined, { vintageId })
    return { error: "This wine couldn't be deleted. It may already be gone, or it was logged by someone else." }
  }

  revalidatePath('/wines')
  revalidatePath('/dashboard')
  revalidatePath(`/wines/${vintageId}`)
  revalidatePath('/map')
  return { error: null }
}
