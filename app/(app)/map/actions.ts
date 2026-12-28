'use server'

import { normalizeView, type MapView } from '@/lib/map/view'
import { getWineriesInView, type WineryPin } from '@/lib/supabase/wineries'
import { logError } from '@/lib/log'

// Called by WineryMap after the map moves. Runs with the signed-in user's
// session, so RLS applies.
export async function loadWineriesInView(view: MapView): Promise<WineryPin[]> {
  const safe = normalizeView(view)
  if (!safe) throw new Error('Invalid map view')

  try {
    return await getWineriesInView(safe)
  } catch (error) {
    logError('loadWineriesInView failed', error)
    throw new Error('Could not load wineries')
  }
}
