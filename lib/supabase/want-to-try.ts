import { createClient } from '@/lib/supabase/server'
import { getDisplayNamesByIds } from '@/lib/supabase/profiles'
import type { Database } from '@/lib/types/database'
import { isUuid } from '@/lib/want-to-try/form'
import { logError } from '@/lib/log'

export type WantToTryEntry = Pick<
  Database['public']['Tables']['want_to_try']['Row'],
  'id' | 'wine_name' | 'winery' | 'vintage' | 'wine_type' | 'region' | 'country' | 'source' | 'note' | 'created_by'
>

export type WantToTryListItem = WantToTryEntry & { addedBy: string | null }

const WANT_TO_TRY_COLUMNS = 'id, wine_name, winery, vintage, wine_type, region, country, source, note, created_by'

// Shared list (#141): both people see every entry, newest first. RLS limits
// reads to allowlisted users.
export async function listWantToTry(): Promise<WantToTryListItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('want_to_try')
    .select(WANT_TO_TRY_COLUMNS)
    .order('created_at', { ascending: false })

  if (error) {
    logError('Failed to load want-to-try list', error)
    return []
  }

  const names = await getDisplayNamesByIds(supabase, [...new Set(data.map((row) => row.created_by))])
  return data.map((row) => ({ ...row, addedBy: names.get(row.created_by) ?? null }))
}

// Used to pre-fill Add Wine from "Tried it → review". Unknown or malformed
// ids come back as null, which leaves the form empty.
export async function getWantToTryEntry(id: string): Promise<WantToTryEntry | null> {
  if (!isUuid(id)) return null

  const supabase = await createClient()
  const { data, error } = await supabase.from('want_to_try').select(WANT_TO_TRY_COLUMNS).eq('id', id).maybeSingle()

  if (error) {
    logError('Failed to load want-to-try entry', error, { id })
    return null
  }
  return data
}
