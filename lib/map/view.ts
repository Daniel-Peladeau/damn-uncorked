export type MapView = { west: number; south: number; east: number; north: number }

// The database function wineries_in_view returns at most this many pins.
export const MAX_PINS = 500

export const WHOLE_WORLD: MapView = { west: -180, south: -90, east: 180, north: 90 }

function wrapLongitude(lng: number): number {
  return ((((lng + 180) % 360) + 360) % 360) - 180
}

// Leaflet's longitudes keep counting past ±180 as the map is dragged around the
// world. Brings them back in range; west > east then means the view crosses the
// date line. Null for anything that isn't a usable view, since the input comes
// from the client.
export function normalizeView(input: unknown): MapView | null {
  if (typeof input !== 'object' || input === null) return null
  const { west, south, east, north } = input as Record<string, unknown>
  if (![west, south, east, north].every(Number.isFinite)) return null

  const view = { west, south, east, north } as MapView
  if (view.west > view.east || view.south > view.north) return null

  const latitudes = { south: Math.max(view.south, -90), north: Math.min(view.north, 90) }
  if (view.east - view.west >= 360) return { ...WHOLE_WORLD, ...latitudes }
  return { west: wrapLongitude(view.west), east: wrapLongitude(view.east), ...latitudes }
}

// The copy of a longitude closest to the map's center, so pins on the far side
// of the date line are drawn beside their neighbors instead of a world away.
export function nearestLongitude(lng: number, centerLng: number): number {
  return lng + 360 * Math.round((centerLng - lng) / 360)
}

// Keeps the pin whose popup is open exactly as it is, even when the new results
// leave it out, so the popup doesn't close or redraw while someone is reading it.
export function mergePins<Pin extends { id: string }>(current: Pin[], next: Pin[], openId: string | null): Pin[] {
  const open = current.find(({ id }) => id === openId)
  return open ? [...next.filter(({ id }) => id !== openId), open] : next
}
