import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { WINE_TYPES, type Wine, type WineType } from '@/lib/types/wine'
import type { SortOption } from '@/lib/types/sort'
import type { WineFilters } from '@/lib/types/filters'
import { mapSearchRowToWine, type SearchWineRow } from '@/lib/supabase/wine-rows'
import { decodeCursor, encodeCursor } from '@/lib/wines/cursor'
import { DEFAULT_CURRENCY, type Currency } from '@/lib/reviews/purchase'
import { logError } from '@/lib/log'

// 24 fills whole rows of both the 2- and 3-column grids.
export const WINE_PAGE_SIZE = 24

export type WinePage = {
  wines: Wine[]
  // Rows matching the search + filters across every page, not just this one.
  matchCount: number
  // Pass back to fetch the page after this one; null when this is the last.
  nextCursor: string | null
}

export type WinePageRequest = {
  sort?: SortOption
  search?: string
  filters?: WineFilters
  cursor?: string
  limit?: number
}

const EMPTY_PAGE: WinePage = { wines: [], matchCount: 0, nextCursor: null }

// Search (accent-insensitive, across name/winery/region/country/grape/type),
// filters, sort and keyset pagination all run in the search_wines RPC, which
// is SECURITY INVOKER so the caller's RLS still applies.
export async function getWinesForUser({
  sort = 'recent',
  search,
  filters,
  cursor,
  limit = WINE_PAGE_SIZE,
}: WinePageRequest = {}): Promise<WinePage> {
  const user = await getCurrentUser()
  if (!user) return EMPTY_PAGE
  const supabase = await createClient()

  const after = decodeCursor(cursor)
  const query = search?.trim()

  const { data, error } = await supabase
    .rpc('search_wines', {
      p_sort: sort,
      p_limit: limit,
      ...(query ? { p_query: query } : {}),
      ...(filters?.types.length ? { p_types: filters.types } : {}),
      ...(filters?.buyAgain ? { p_buy_again: true } : {}),
      ...(filters?.status ? { p_status: filters.status } : {}),
      ...(after ? { p_cursor_null: after.sortNull, p_cursor_key: after.sortKey, p_cursor_id: after.id } : {}),
    })
    .returns<SearchWineRow[]>()

  if (error) throw error

  const rows = data ?? []
  const wines = rows.map(mapSearchRowToWine).filter((wine): wine is Wine => wine !== null)
  const last = rows.at(-1)

  return {
    wines,
    // Every row carries the same window count; a page past the end has no
    // rows to read it from, but then nothing is shown anyway.
    matchCount: rows[0]?.match_count ?? 0,
    nextCursor:
      rows.length === limit && last?.id && last.sort_key !== null && last.sort_null !== null
        ? encodeCursor({ sortNull: last.sort_null, sortKey: last.sort_key, id: last.id })
        : null,
  }
}

export type CollectionSummary = {
  // Every logged vintage, before any search/filter — tells "nothing logged
  // yet" apart from "nothing matches".
  totalCount: number
  // Only types that would return something, for the filter chips.
  loggedTypes: WineType[]
  myAverageOverall: number | null
  buyAgainCount: number
}

const EMPTY_SUMMARY: CollectionSummary = { totalCount: 0, loggedTypes: [], myAverageOverall: null, buyAgainCount: 0 }

export async function getCollectionSummary(): Promise<CollectionSummary> {
  const user = await getCurrentUser()
  if (!user) return EMPTY_SUMMARY
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('wine_collection_summary').maybeSingle()

  if (error) throw error
  if (!data) return EMPTY_SUMMARY

  // Same nullability caveat as search_wines: avg() is null with no reviews.
  const average = data.my_avg_overall as number | null
  const types = new Set(data.logged_types ?? [])

  return {
    totalCount: data.total_count ?? 0,
    loggedTypes: WINE_TYPES.filter((type) => types.has(type)),
    myAverageOverall: average,
    buyAgainCount: data.buy_again_count ?? 0,
  }
}

// Dashboard value insights (#135): the caller's own priced reviews, in one
// currency for now. Both RPCs are SECURITY INVOKER and filter on auth.uid().
export const VALUE_MAX_PRICE = 25
// Below this many priced reviews the section stays hidden rather than
// showing a near-empty card.
export const MIN_PRICED_REVIEWS = 3
const BEST_VALUE_LIMIT = 3

export type BestValueWine = {
  vintageId: string
  vintageYear: number | null
  name: string
  winery: string | null
  type: WineType
  overall: number
  price: number
}

export type ValueInsights = {
  currency: Currency
  maxPrice: number
  pricedCount: number
  averageSpend: number | null
  spendByType: { type: WineType; count: number; average: number }[]
  bestValue: BestValueWine[]
}

export async function getValueInsights(currency: Currency = DEFAULT_CURRENCY): Promise<ValueInsights> {
  const empty: ValueInsights = {
    currency,
    maxPrice: VALUE_MAX_PRICE,
    pricedCount: 0,
    averageSpend: null,
    spendByType: [],
    bestValue: [],
  }
  const user = await getCurrentUser()
  if (!user) return empty
  const supabase = await createClient()

  const [spend, best] = await Promise.all([
    supabase.rpc('value_spend_by_type', { p_currency: currency }),
    supabase.rpc('best_value_wines', {
      p_max_price: VALUE_MAX_PRICE,
      p_currency: currency,
      p_limit: BEST_VALUE_LIMIT,
    }),
  ])
  // An optional section: log and hide it rather than failing the whole
  // dashboard through its error boundary.
  if (spend.error || best.error) {
    logError('Failed to load value insights', spend.error ?? best.error)
    return empty
  }

  // Postgres numeric can arrive as a string, so coerce every amount.
  const byType = new Map(
    (spend.data ?? []).map((row) => [
      row.wine_type,
      { count: Number(row.priced_count), total: Number(row.total_spent) },
    ])
  )
  const spendByType = WINE_TYPES.flatMap((type) => {
    const row = byType.get(type)
    return row && row.count > 0 ? [{ type, count: row.count, average: row.total / row.count }] : []
  })
  const pricedCount = spendByType.reduce((sum, row) => sum + row.count, 0)
  const totalSpent = [...byType.values()].reduce((sum, row) => sum + row.total, 0)

  return {
    ...empty,
    pricedCount,
    // Weighted by bottle, not an average of the per-type averages.
    averageSpend: pricedCount > 0 ? totalSpent / pricedCount : null,
    spendByType,
    bestValue: (best.data ?? []).map((row) => ({
      vintageId: row.vintage_id,
      // The generated types say non-null, but vintage_year is nullable and
      // the winery is a left join.
      vintageYear: (row.vintage_year as number | null) ?? null,
      name: row.wine_name,
      winery: (row.winery_name as string | null) ?? null,
      type: row.wine_type,
      overall: Number(row.overall),
      price: Number(row.price_paid),
    })),
  }
}
