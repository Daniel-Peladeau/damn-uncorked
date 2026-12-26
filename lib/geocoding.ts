// Best-effort winery geocoding via OpenStreetMap's Nominatim — free, no API
// key, and consistent with the OSM tiles already used on /map. Users type a
// winery name (not coordinates, which they wouldn't know); this fills in the
// map pin location in the background. A failed or empty lookup just means
// the winery won't have a pin yet — it never blocks saving the wine.
import { logError } from '@/lib/log'

// GEOCODER_URL can point at another service that speaks Nominatim's API.
const GEOCODER_SEARCH_URL = process.env.GEOCODER_URL || 'https://nominatim.openstreetmap.org/search'

const RESULT_LIMIT = 10

export type GeocodeResult = { lat: number; lng: number }

export type NominatimPlace = {
  lat: string
  lon: string
  category: string
  type: string
  addresstype?: string
}

type PlacePicker = (places: NominatimPlace[]) => NominatimPlace | null

const isKind = (place: NominatimPlace, ...kinds: string[]) => kinds.includes(`${place.category}/${place.type}`)

const LARGE_AREA_TYPES = ['region', 'state', 'province', 'county', 'country']
const TRANSPORT_CATEGORIES = ['highway', 'railway', 'aeroway']

const isSettlementOrArea = (place: NominatimPlace) =>
  place.category === 'place' || isKind(place, 'boundary/administrative')

// Best match first. Nominatim ranks by how well the text matches, not by what
// the place is, so its first result can't be trusted for a wine region:
// "Napa Valley, United States" returns a subdivision in Missouri ahead of the
// Napa Valley AVA. Rivers rank above towns because many regions are named
// after one ("Mosel, Germany" otherwise matches a suburb of Zwickau).
const REGION_PREFERENCES: ((place: NominatimPlace) => boolean)[] = [
  (place) => isKind(place, 'boundary/viticulture'),
  (place) => isSettlementOrArea(place) && LARGE_AREA_TYPES.includes(place.addresstype ?? ''),
  (place) => isKind(place, 'waterway/river'),
  isSettlementOrArea,
  (place) => isKind(place, 'landuse/vineyard'),
]

// Returns null when nothing looks like a region, so the caller moves on to a
// broader query instead of pinning a street or an airport.
export function pickRegion(places: NominatimPlace[]): NominatimPlace | null {
  for (const matches of REGION_PREFERENCES) {
    const place = places.find(matches)
    if (place) return place
  }
  return null
}

export function pickWinery(places: NominatimPlace[]): NominatimPlace | null {
  return (
    places.find((place) => isKind(place, 'craft/winery', 'shop/wine', 'landuse/vineyard')) ??
    places.find(
      (place) => !TRANSPORT_CATEGORIES.includes(place.category) && !isKind(place, 'landuse/residential', 'landuse/railway')
    ) ??
    null
  )
}

// Shared by searchNominatim (single best-effort result) and
// searchNominatimCandidates (several labeled results for the Add Wine
// form) — same request shape, timeout, and User-Agent requirement for
// both, kept in one place so the two can't drift apart. Each caller does its
// own response-shape parsing, since one maps a single `{lat,lng}` and the
// other maps several `{lat,lng,displayName}` entries.
async function fetchNominatimSearch(query: string, limit: number): Promise<Response | null> {
  try {
    const url = new URL(GEOCODER_SEARCH_URL)
    url.searchParams.set('q', query)
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('limit', String(limit))

    const response = await fetch(url, {
      // Nominatim's usage policy requires an identifying User-Agent for every request.
      headers: { 'User-Agent': 'damn-uncorked (private wine log; github.com/Daniel-Peladeau/damn-uncorked)' },
      // A hanging request here would otherwise block the wine-save server
      // action (or the location-search API route) indefinitely, not just delay it.
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      logError('Nominatim search failed', undefined, { status: response.status })
      return null
    }

    return response
  } catch (error) {
    logError('Nominatim search request failed', error)
    return null
  }
}

async function searchNominatim(query: string, pick: PlacePicker): Promise<GeocodeResult | null> {
  const response = await fetchNominatimSearch(query, RESULT_LIMIT)
  if (!response) return null

  try {
    const place = pick((await response.json()) as NominatimPlace[])
    if (!place) return null

    const lat = Number.parseFloat(place.lat)
    const lng = Number.parseFloat(place.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

    return { lat, lng }
  } catch (error) {
    logError('Failed to parse Nominatim response', error)
    return null
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Many wineries — especially larger brands like "Kim Crawford" that are
// produced under contract rather than at a single visitable estate — aren't
// mapped as a specific place in OpenStreetMap, so the full "name, region,
// country" query often comes back empty. Degrading to "region, country" and
// then just "country" gives the pin progressively coarser but still
// meaningful precision instead of no pin at all. Deliberately does NOT fall
// back to the name alone without region/country context — a bare winery
// name is prone to matching an unrelated place entirely (e.g. "Kim Crawford"
// alone matches a department store in Hong Kong named "Lane Crawford").
export async function geocodeWinery(
  name: string,
  region: string,
  country: string
): Promise<GeocodeResult | null> {
  const queries = [[name, region, country], [region, country], [country]]
    .map((parts) => parts.filter(Boolean).join(', '))
    .filter((query, index, all) => query.length > 0 && all.indexOf(query) === index)

  for (const [index, query] of queries.entries()) {
    if (index > 0) await sleep(1000) // Nominatim's usage policy: max 1 request/second.

    const result = await searchNominatim(query, index === 0 ? pickWinery : pickRegion)
    if (result) return result
  }

  return null
}

// geography columns accept EWKT text on insert/update through PostgREST —
// there's no binary/WKB support from the JS client, so this is the standard way.
export function toGeographyPoint({ lat, lng }: GeocodeResult): string {
  return `SRID=4326;POINT(${lng} ${lat})`
}

export type GeocodeCandidate = GeocodeResult & { displayName: string }

// Separate from `geocodeWinery` above (server-only, single-result,
// best-effort post-save geocoding): this returns several ranked, labeled
// candidates for the Add Wine form's "Find location" button (GitHub issues
// #68, #170), called from app/api/geocode/route.ts. The browser
// can't call Nominatim directly for this — fetch() can't set a custom
// User-Agent, which Nominatim's usage policy requires — so this always runs
// server-side, proxied through that route. Returns null when the lookup
// failed, so the form doesn't report an outage as "no match".
export async function searchNominatimCandidates(query: string, limit = 5): Promise<GeocodeCandidate[] | null> {
  const response = await fetchNominatimSearch(query, limit)
  if (!response) return null

  try {
    const results = (await response.json()) as { lat: string; lon: string; display_name: string }[]

    return results
      .map((result) => ({
        lat: Number.parseFloat(result.lat),
        lng: Number.parseFloat(result.lon),
        displayName: result.display_name,
      }))
      .filter((candidate) => Number.isFinite(candidate.lat) && Number.isFinite(candidate.lng))
  } catch (error) {
    logError('Failed to parse Nominatim response', error)
    return null
  }
}

// Parses the hidden `wineryLat`/`wineryLng` fields the Add Wine form submits
// when the user picked a result from the location search. Never
// trusted blindly — a hidden field is exactly as client-editable as a
// visible one, and this server action is reachable directly, not just
// through that UI. Anything missing, malformed, or out of the valid
// lat/lng range returns null, which falls through to the existing
// best-effort post-save geocoding rather than saving garbage coordinates.
export function parseSelectedLocation(latRaw: string, lngRaw: string): GeocodeResult | null {
  if (latRaw.length === 0 || lngRaw.length === 0) return null

  const lat = Number.parseFloat(latRaw)
  const lng = Number.parseFloat(lngRaw)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null

  return { lat, lng }
}

// Always returns a definite `location` value (never omits the key) so a
// caller updating an EXISTING winery correctly clears a now-stale pin when
// re-geocoding fails, rather than silently leaving old coordinates in place
// while the region/country text next to them changes.
export async function geocodeToLocationPatch(
  name: string,
  region: string,
  country: string
): Promise<{ location: string | null }> {
  const location = await geocodeWinery(name, region, country)
  return { location: location ? toGeographyPoint(location) : null }
}
