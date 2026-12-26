import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  geocodeWinery,
  parseSelectedLocation,
  pickRegion,
  pickWinery,
  searchNominatimCandidates,
  toGeographyPoint,
  type NominatimPlace,
} from './geocoding'
// Real Nominatim responses, saved 2026-12-25. Data © OpenStreetMap contributors (ODbL).
import fixtures from './geocoding.fixtures.json'

// No cache and no waiting here; lib/outside-lookup.test.ts covers both.
vi.mock('next/cache', () => ({ unstable_cache: (run: () => unknown) => run }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ rpc: () => ({ abortSignal: async () => ({ data: 0, error: null }) }) }),
}))

function place(category: string, type: string, addresstype = type): NominatimPlace {
  return { lat: '1', lon: '2', category, type, addresstype }
}

const street = place('highway', 'residential')
const suburbanTract = place('landuse', 'residential')
const airport = place('aeroway', 'aerodrome')
const restaurant = place('amenity', 'restaurant')

describe('pickRegion', () => {
  it.each([
    ['Napa Valley', fixtures.napaValley, 'Napa Valley AVA, Napa County, California'],
    ['Champagne', fixtures.champagne, 'Grand Est'],
    ['Willamette Valley', fixtures.willametteValley, 'Willamette Valley Vineyards, Marion County, Oregon'],
    ['Mosel', fixtures.mosel, 'Mosel, Euren, Trier'],
  ])('finds the wine region for %s, which is not the first result', (_name, places, expected) => {
    expect(places[0].display_name).not.toContain(expected)
    expect(pickRegion(places)).toMatchObject({ display_name: expect.stringContaining(expected) })
  })

  it('prefers wine regions, then large areas, rivers, towns and vineyards', () => {
    const ranked = [
      place('boundary', 'viticulture', 'region'),
      place('boundary', 'administrative', 'state'),
      place('waterway', 'river'),
      place('boundary', 'administrative', 'town'),
      place('landuse', 'vineyard'),
    ]
    for (let start = 0; start < ranked.length; start++) {
      expect(pickRegion(ranked.slice(start).reverse())).toBe(ranked[start])
    }
  })

  it('keeps the order it was given within the same kind of place', () => {
    const first = place('place', 'town')
    expect(pickRegion([first, place('place', 'town')])).toBe(first)
  })

  it('returns null when nothing is a region', () => {
    expect(pickRegion([])).toBeNull()
    expect(pickRegion([street, suburbanTract, airport, restaurant])).toBeNull()
  })
})

describe('pickWinery', () => {
  it.each([
    ['craft', 'winery'],
    ['shop', 'wine'],
    ['landuse', 'vineyard'],
  ])('prefers %s/%s over an earlier result', (category, type) => {
    const winery = place(category, type)
    expect(pickWinery([restaurant, winery])).toBe(winery)
  })

  it('otherwise takes the first result that is not a road, railway, airport or housing', () => {
    expect(pickWinery([street, airport, suburbanTract, place('railway', 'station'), restaurant])).toBe(restaurant)
  })

  it('returns null when only unsuitable places match', () => {
    expect(pickWinery([])).toBeNull()
    expect(pickWinery([street, suburbanTract])).toBeNull()
  })
})

describe('parseSelectedLocation', () => {
  it('accepts coordinates in range, including the limits', () => {
    expect(parseSelectedLocation('38.44', '-122.35')).toEqual({ lat: 38.44, lng: -122.35 })
    expect(parseSelectedLocation('-90', '180')).toEqual({ lat: -90, lng: 180 })
  })

  it.each([
    ['', '-122'],
    ['38', ''],
    ['abc', '-122'],
    ['Infinity', '0'],
    ['90.1', '0'],
    ['0', '-180.1'],
  ])('rejects lat %j, lng %j', (lat, lng) => {
    expect(parseSelectedLocation(lat, lng)).toBeNull()
  })
})

it('writes points longitude first, as PostGIS expects', () => {
  expect(toGeographyPoint({ lat: 38.44, lng: -122.35 })).toBe('SRID=4326;POINT(-122.35 38.44)')
})

describe('lookups', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const respondWith = (response: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(response))

  it('returns labeled results and drops ones without usable coordinates', async () => {
    respondWith(async () =>
      Response.json([
        { lat: '38.4', lon: '-122.3', display_name: 'Napa Valley' },
        { lat: 'n/a', lon: '0', display_name: 'Broken' },
      ])
    )
    expect(await searchNominatimCandidates('Napa')).toEqual([{ lat: 38.4, lng: -122.3, displayName: 'Napa Valley' }])
  })

  it('tells no match apart from a failed lookup', async () => {
    respondWith(async () => Response.json([]))
    expect(await searchNominatimCandidates('Nowhere')).toEqual([])

    respondWith(async () => new Response('busy', { status: 429 }))
    expect(await searchNominatimCandidates('Napa')).toBeNull()

    respondWith(async () => Promise.reject(new TypeError('fetch failed')))
    expect(await searchNominatimCandidates('Napa')).toBeNull()

    respondWith(async () => new Response('<html>'))
    expect(await searchNominatimCandidates('Napa')).toBeNull()

    respondWith(async () => Response.json({ error: 'Unable to geocode' }))
    expect(await searchNominatimCandidates('Napa')).toBeNull()
  })
  it('gives up without throwing when the service is down, so the wine still saves', async () => {
    respondWith(async () => Promise.reject(new TypeError('fetch failed')))
    expect(await geocodeWinery('Domaine Carneros', 'Carneros', 'United States')).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('falls back to the region only when the winery has no match', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: URL) =>
        Response.json(url.searchParams.get('q') === 'Carneros, United States' ? [place('place', 'region')] : [])
      )
    )
    expect(await geocodeWinery('Unmapped', 'Carneros', 'United States')).toEqual({ lat: 1, lng: 2 })
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
