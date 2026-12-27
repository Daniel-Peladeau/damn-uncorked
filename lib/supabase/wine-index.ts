import { createClient, getCurrentUser } from '@/lib/supabase/server'
import type { WineType } from '@/lib/types/wine'
import { WINE_SEARCH_LIMIT } from '@/lib/wines/palette-search'

export type WineIndexEntry = {
  id: string
  name: string
  winery: string
  vintage: number | null
  type: WineType
}

// Just enough to find and open a bottle from the command palette: the newest
// matches, or the newest wines when the query is empty.
export async function searchWineIndex(query: string): Promise<WineIndexEntry[]> {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) return []

  const { data, error } = await supabase.rpc('search_wine_index', { p_query: query, p_limit: WINE_SEARCH_LIMIT })
  if (error) throw error

  return data.map((row) => ({
    id: row.id,
    name: row.wine_name,
    // Generated types mark every function column non-null, but these two can be.
    winery: (row.winery_name as string | null) ?? '',
    vintage: row.vintage_year as number | null,
    type: row.wine_type,
  }))
}
