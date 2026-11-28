'use server'

import { getWinesForUser, type WinePage } from '@/lib/supabase/queries'
import { isSortOption } from '@/lib/types/sort'
import { parseWineFilters } from '@/lib/types/filters'
import { logError } from '@/lib/log'

export type WineListParams = {
  sort?: string
  q?: string
  type?: string
  buy?: string
  status?: string
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

// Called by WineList's "Load more" button. Server action arguments are
// client-controlled, so every field is re-parsed the same way the page
// parses its URL rather than trusted as typed. Runs with the signed-in
// user's session, so RLS applies.
export async function loadMoreWines(params: WineListParams, cursor: string): Promise<WinePage> {
  const safe = typeof params === 'object' && params !== null ? params : {}
  const sort = asString(safe.sort)
  const q = asString(safe.q)

  try {
    return await getWinesForUser({
      sort: isSortOption(sort) ? sort : 'recent',
      search: q,
      filters: parseWineFilters({
        type: asString(safe.type),
        buy: asString(safe.buy),
        status: asString(safe.status),
      }),
      cursor: asString(cursor),
    })
  } catch (error) {
    logError('loadMoreWines failed', error)
    throw new Error('Could not load more wines')
  }
}
