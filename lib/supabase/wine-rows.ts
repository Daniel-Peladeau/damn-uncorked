import type { Database } from '@/lib/types/database'
import type { Wine } from '@/lib/types/wine'

// Postgres doesn't report nullability for a function's RETURNS TABLE
// columns, so the generated type marks every column non-null. Most can be
// null here (left-joined winery and review, unset vintage year), so widen
// them all rather than trust the generated shape.
type GeneratedSearchRow = Database['public']['Functions']['search_wines']['Returns'][number]
export type SearchWineRow = { [K in keyof GeneratedSearchRow]: GeneratedSearchRow[K] | null }

export function mapSearchRowToWine(row: SearchWineRow): Wine | null {
  // id, name and type come from inner joins and are never null in
  // practice; skip the row rather than render a broken card if they are.
  if (!row.id || !row.wine_name || !row.wine_type) return null

  return {
    id: row.id,
    name: row.wine_name,
    winery: row.winery_name ?? '',
    vintage: row.vintage_year ?? 0,
    region: row.region ?? '',
    country: row.country ?? '',
    grapes: row.grapes ?? [],
    type: row.wine_type,
    ratings: {
      appearance: row.appearance ?? undefined,
      nose: row.nose ?? undefined,
      palate: row.palate ?? undefined,
      finish: row.finish ?? undefined,
      value: row.value ?? undefined,
      overall: row.overall ?? undefined,
    },
    tastingNotes: row.tasting_notes ?? undefined,
    foodPairing: row.food_pairing ?? undefined,
    wouldBuyAgain: row.would_buy_again ?? undefined,
    reviewedByMe: row.reviewed_by_me === true,
    reviewedByPartner: row.reviewed_by_partner === true,
  }
}
