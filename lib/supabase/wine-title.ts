import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { logError } from '@/lib/log'

const FALLBACK_TITLE = 'Wine'

// Tab title for a wine vintage, e.g. "2022 Sancerre · Domaine X". Only used
// on signed-in pages (proxy.ts gates /wines/*), so wine names never reach a
// public link preview. A failed lookup falls back to a generic title rather
// than throwing: the page itself reports the error or 404s.
export const getWineTitle = cache(async (vintageId: string): Promise<string> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('wine_vintages')
    .select('vintage_year, wines ( name, wineries ( name ) )')
    .eq('id', vintageId)
    .maybeSingle()

  if (error) {
    logError('Failed to load wine title for metadata', error, { vintageId })
    return FALLBACK_TITLE
  }
  if (!data?.wines) return FALLBACK_TITLE

  const wine = data.vintage_year ? `${data.vintage_year} ${data.wines.name}` : data.wines.name
  const winery = data.wines.wineries?.name
  return winery ? `${wine} · ${winery}` : wine
})
