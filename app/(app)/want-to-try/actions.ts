'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { isUuid, parseWantToTryFields } from '@/lib/want-to-try/form'
import { logError } from '@/lib/log'

export type WantToTryFormState = {
  error: string | null
  // Bumped on every successful add so the form can reset itself.
  addedCount: number
}

export type RemoveWantToTryState = { error: string | null }

const GENERIC_ERROR = 'Something went wrong. Please try again.'

export async function addWantToTry(prevState: WantToTryFormState, formData: FormData): Promise<WantToTryFormState> {
  const parsed = parseWantToTryFields(formData)
  if (!parsed.ok) return { ...prevState, error: parsed.error }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ...prevState, error: 'You must be signed in to add a wine.' }

  // RLS requires created_by = auth.uid() and allowlist membership.
  const { error } = await supabase.from('want_to_try').insert({ ...parsed.fields, created_by: user.id })
  if (error) {
    logError('Failed to add want-to-try entry', error)
    return { ...prevState, error: GENERIC_ERROR }
  }

  revalidatePath('/want-to-try')
  return { error: null, addedCount: prevState.addedCount + 1 }
}

// Either person can remove any entry — it's one shared list. The trailing
// two params exist only to satisfy useActionState's action signature.
export async function removeWantToTry(
  id: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _prevState: RemoveWantToTryState,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _formData: FormData
): Promise<RemoveWantToTryState> {
  if (!isUuid(id)) return { error: GENERIC_ERROR }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'You must be signed in to remove a wine.' }

  // .select('id') tells a real delete apart from a zero-row no-op (already
  // removed by the other person, or blocked by RLS).
  const { data, error } = await supabase.from('want_to_try').delete().eq('id', id).select('id')
  if (error) {
    logError('Failed to remove want-to-try entry', error, { id })
    return { error: GENERIC_ERROR }
  }
  if (data.length === 0) {
    logError('Want-to-try remove matched no rows', undefined, { id })
  }

  revalidatePath('/want-to-try')
  return { error: null }
}
