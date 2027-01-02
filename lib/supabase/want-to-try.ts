import { createClient } from '@/lib/supabase/server'
import { getDisplayNamesByIds } from '@/lib/supabase/profiles'
import type { Database } from '@/lib/types/database'
import { encodeCursor, type WantToTryCursor } from '@/lib/want-to-try/cursor'
import { isUuid } from '@/lib/want-to-try/form'
import type { EntryPage } from '@/lib/want-to-try/pages'
import { logError } from '@/lib/log'

export type WantToTryEntry = Pick<
  Database['public']['Tables']['want_to_try']['Row'],
  | 'id'
  | 'wine_name'
  | 'winery'
  | 'vintage'
  | 'wine_type'
  | 'region'
  | 'country'
  | 'source'
  | 'note'
  | 'created_by'
  | 'created_at'
>

export type WantToTryListItem = WantToTryEntry & { addedBy: string | null }
export type WantToTryPage = EntryPage<WantToTryListItem>

const WANT_TO_TRY_COLUMNS = 'id, wine_name, winery, vintage, wine_type, region, country, source, note, created_by, created_at'

const PAGE_SIZE = 50

// Shared list (#141): every member sees every entry, newest first, one page at a
// time. RLS limits reads to allowlisted users.
export async function getWantToTryPage(after: WantToTryCursor | null = null): Promise<WantToTryPage> {
  const supabase = await createClient()
  let query = supabase
    .from('want_to_try')
    .select(WANT_TO_TRY_COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    // One extra row tells whether there is another page.
    .limit(PAGE_SIZE + 1)

  if (after) {
    // The first condition repeats part of the second so the created_at index
    // can skip straight to this page.
    query = query
      .lte('created_at', after.createdAt)
      .or(`created_at.lt."${after.createdAt}",id.lt.${after.id}`)
  }

  const { data, error } = await query
  if (error) throw error

  const rows = data.slice(0, PAGE_SIZE)
  const last = rows.at(-1)
  const names = await getDisplayNamesByIds(supabase, [...new Set(rows.map((row) => row.created_by))])
  return {
    entries: rows.map((row) => ({ ...row, addedBy: names.get(row.created_by) ?? null })),
    nextCursor: last && data.length > PAGE_SIZE ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
  }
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
