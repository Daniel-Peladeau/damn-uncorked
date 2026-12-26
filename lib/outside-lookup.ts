// Shared path for every call to a free outside service (GitHub issue #170):
// results are reused for up to 30 days, and new requests are spaced out across the
// whole app. The spacing lives in Postgres (`reserve_lookup`) because Vercel
// runs several instances, so an in-memory limit couldn't see them all.
import { createHash } from 'node:crypto'
import { unstable_cache } from 'next/cache'
import { logError } from '@/lib/log'
import { createClient } from '@/lib/supabase/server'

// The names and limits are defined in the database function.
export type LookupProvider = 'nominatim' | 'open-food-facts'

const CACHE_SECONDS = 30 * 24 * 60 * 60
const RESERVATION_TIMEOUT_MS = 1500

class LookupSkipped extends Error {}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Hashed because Next logs the key if a refresh fails, and queries are
// user-typed text that must stay out of the logs (see lib/log.ts).
function cacheKey(provider: LookupProvider, query: string): string {
  const normalized = query.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
  return createHash('sha256').update(`${provider}\n${normalized}`).digest('hex')
}

// Returns null when the lookup failed or was skipped because the service is
// busy; callers treat it as best-effort. `request` must throw on failure:
// whatever it returns, including "nothing found", is cached.
export async function outsideLookup<T>(
  provider: LookupProvider,
  query: string,
  request: (query: string) => Promise<T>
): Promise<T | null> {
  try {
    // Created out here because cookies can't be read inside the cache.
    const supabase = await createClient()

    const cachedRequest = unstable_cache(
      // Next adds this function's source text to the cache key, and minifying
      // makes that differ between the API route and the server actions. A bound
      // function has no source text, so both share one entry. The key therefore
      // won't notice code changes: raise the version if cached shapes change.
      (async () => {
        const { data: waitMs, error } = await supabase
          .rpc('reserve_lookup', { p_provider: provider })
          .abortSignal(AbortSignal.timeout(RESERVATION_TIMEOUT_MS))
        if (error) throw error
        // Null means the wait would be too long. The generated type omits it.
        if (typeof waitMs !== 'number') throw new LookupSkipped('Service is busy')
        if (waitMs > 0) await sleep(waitMs)
        return request(query)
      }).bind(null),
      ['outside-lookup-v1', cacheKey(provider, query)],
      { revalidate: CACHE_SECONDS }
    )
    return await cachedRequest()
  } catch (error) {
    if (!(error instanceof LookupSkipped)) logError('Outside lookup failed', error, { provider })
    return null
  }
}
