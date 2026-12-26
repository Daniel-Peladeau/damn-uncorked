// Best-effort winery geocoding via OpenStreetMap's Nominatim — free, no API
// key, and consistent with the OSM tiles already used on /map. Users type a
// winery name (not coordinates, which they wouldn't know); this fills in the
// map pin location in the background. A failed or empty lookup just means
// the winery won't have a pin yet — it never blocks saving the wine.
import { outsideLookup } from '@/lib/outside-lookup'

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

type LabeledPlace = NominatimPlace & { display_name: string }

// Throws on any failure, so outsideLookup never caches one.
async function requestNominatim(query: string): Promise<LabeledPlace[]> {
  const url = new URL(GEOCODER_SEARCH_URL)
  url.searchParams.set('q', query)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('limit', String(RESULT_LIMIT))

  const response = await fetch(url, {
    // Nominatim's usage policy requires an identifying User-Agent for every request.
    headers: { 'User-Agent': 'damn-uncorked (private wine log; github.com/Daniel-Peladeau/damn-uncorked)' },
    // A hanging request here would otherwise block the wine-save server
    // action (or the location-search API route) indefinitely, not just delay it.
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error(`Nominatim responded with ${response.status}`)

  const places: unknown = await response.json()
  if (!Array.isArray(places)) throw new Error('Nominatim returned an unexpected response')
  return (places as LabeledPlace[]).map(({ lat, lon, category, type, addresstype, display_name }) => ({
    lat,
    lon,
    category,
    type,
    addresstype,
    display_name,
  }))
}

// Shared by geocodeWinery and searchNominatimCandidates, with the same
// result limit, so saving right after "Find location" reuses that lookup.
function lookUpPlaces(query: string): Promise<LabeledPlace[] | null> {
  return outsideLookup('nominatim', query, requestNominatim)
}

function toLocation(place: NominatimPlace): GeocodeResult | null {
  const lat = Number.parseFloat(place.lat)
  const lng = Number.parseFloat(place.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

  return { lat, lng }
}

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
    const places = await lookUpPlaces(query)
    // Failed or skipped, which isn't "no match": falling back would save a
    // vaguer pin than the winery deserves, and make a slow save slower.
    if (!places) return null

    const place = index === 0 ? pickWinery(places) : pickRegion(places)
    const location = place && toLocation(place)
    if (location) return location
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
  const places = await lookUpPlaces(query)
  if (!places) return null

  return places
    .map((place) => ({
      lat: Number.parseFloat(place.lat),
      lng: Number.parseFloat(place.lon),
      displayName: place.display_name,
    }))
    .filter((candidate) => Number.isFinite(candidate.lat) && Number.isFinite(candidate.lng))
    .slice(0, limit)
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
