'use server'

import { searchWineIndex, type WineIndexEntry } from '@/lib/supabase/wine-index'
import { normalizeQuery } from '@/lib/wines/palette-search'
import { logError } from '@/lib/log'

// Called from the client-side CommandPalette as the user types. Runs with the
// signed-in user's session through the server Supabase client, so RLS applies.
export async function loadWineIndex(query: string): Promise<WineIndexEntry[]> {
  // The declared type isn't enforced on what a client actually sends.
  if (typeof query !== 'string') throw new Error('Invalid search')

  try {
    return await searchWineIndex(normalizeQuery(query))
  } catch (error) {
    logError('loadWineIndex failed', error)
    throw new Error('Could not load wines')
  }
}
