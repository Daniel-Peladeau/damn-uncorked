import type { ServerSupabaseClient } from '@/lib/supabase/server'
import { getDisplayNamesByIds } from '@/lib/supabase/profiles'
import type { CellValue } from '@/lib/export/csv'
import { compareNewestFirst, fetchAllById } from '@/lib/export/pages'
import { logError } from '@/lib/log'

const PAGE_SIZE = 500

// Every review with its wine, winery, vintage and grapes, for the CSV export
// (GitHub issue #144). The explicit FK hints keep the embeds unambiguous to
// PostgREST if a view or second foreign key ever relates the same tables.
const EXPORT_SELECT = `
  id, user_id, tasted_on, appearance, nose, palate, finish, value, overall,
  tasting_notes, food_pairing, occasion, would_buy_again, price_paid, currency,
  purchase_location, created_at,
  wine_vintages!reviews_wine_vintage_id_fkey(
    vintage_year,
    wines!wine_vintages_wine_id_fkey(
      name, wine_type, region, country, appellation,
      wineries!wines_winery_id_fkey(name, region, country),
      wine_grapes!wine_grapes_wine_id_fkey(percentage, grapes(name))
    )
  )
`

export const EXPORT_HEADER = [
  'Reviewer',
  'Wine',
  'Winery',
  'Vintage',
  'Type',
  'Grapes',
  'Region',
  'Country',
  'Appellation',
  'Tasted on',
  'Appearance',
  'Nose',
  'Palate',
  'Finish',
  'Value',
  'Overall',
  'Would buy again',
  'Price paid',
  'Currency',
  'Purchase location',
  'Occasion',
  'Food pairing',
  'Tasting notes',
] as const

type GrapeRow = { percentage: number | null; grapes: { name: string } | null }

function formatGrapes(rows: GrapeRow[]): string | null {
  const parts = [...rows]
    .sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))
    .flatMap(({ percentage, grapes }) => {
      if (!grapes) return []
      return [percentage === null ? grapes.name : `${grapes.name} ${percentage}%`]
    })
  return parts.length > 0 ? parts.join('; ') : null
}

async function fetchReviewPage(supabase: ServerSupabaseClient, afterId: string | null) {
  const reviews = supabase.from('reviews').select(EXPORT_SELECT)
  const { data, error } = await (afterId === null ? reviews : reviews.gt('id', afterId))
    .order('id', { ascending: true })
    .limit(PAGE_SIZE)

  if (error) {
    logError('Failed to load reviews for export', error)
    throw new Error('Failed to load reviews for export.')
  }
  return data
}

// Rows in EXPORT_HEADER order. Throws if any page fails so the route can
// return an error instead of a silently partial backup.
export async function getExportRows(supabase: ServerSupabaseClient): Promise<CellValue[][]> {
  const reviews = (await fetchAllById((afterId) => fetchReviewPage(supabase, afterId))).sort(compareNewestFirst)

  const names = await getDisplayNamesByIds(supabase, [...new Set(reviews.map((review) => review.user_id))])

  return reviews.map((review) => {
    const vintage = review.wine_vintages
    const wine = vintage?.wines ?? null
    const winery = wine?.wineries ?? null

    return [
      names.get(review.user_id) ?? null,
      wine?.name ?? null,
      winery?.name ?? null,
      vintage?.vintage_year ?? null,
      wine?.wine_type ?? null,
      formatGrapes(wine?.wine_grapes ?? []),
      wine?.region ?? winery?.region ?? null,
      wine?.country ?? winery?.country ?? null,
      wine?.appellation ?? null,
      review.tasted_on,
      review.appearance,
      review.nose,
      review.palate,
      review.finish,
      review.value,
      review.overall,
      review.would_buy_again,
      review.price_paid,
      review.currency,
      review.purchase_location,
      review.occasion,
      review.food_pairing,
      review.tasting_notes,
    ]
  })
}
