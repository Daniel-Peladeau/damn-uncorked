import { createClient } from '@/lib/supabase/server'
import type { MapView } from '@/lib/map/view'

export type WineryPin = {
  id: string
  name: string
  region: string | null
  country: string | null
  lat: number
  lng: number
  // The newest few; wineCount is the full number.
  wines: { vintageId: string; label: string }[]
  wineCount: number
}

type PinWine = { id: string; name: string; year: number | null }

// Wineries are a shared catalog, so this returns every located winery in the
// view (at most MAX_PINS) regardless of who logged its wines. A view with
// west > east crosses the date line.
export async function getWineriesInView(view: MapView): Promise<WineryPin[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('wineries_in_view', {
    p_west: view.west,
    p_south: view.south,
    p_east: view.east,
    p_north: view.north,
  })
  if (error) throw error

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    // Generated types mark every function column non-null, but these two can be.
    region: row.region as string | null,
    country: row.country as string | null,
    lat: row.lat,
    lng: row.lng,
    wines: (row.wines as PinWine[]).map(({ id, name, year }) => ({
      vintageId: id,
      label: year ? `${name} ${year}` : name,
    })),
    wineCount: row.wine_count,
  }))
}

// The area covering every located winery, or null when there are none.
export async function getWineryBounds(): Promise<MapView | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('winery_bounds').single()
  if (error) throw error

  // With no located wineries every column is null, whatever the types say.
  return (data.west as number | null) === null ? null : data
}
