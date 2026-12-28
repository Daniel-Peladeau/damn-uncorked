'use client'

import { memo, useMemo, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import Link from 'next/link'
import { useVisibleWineries } from '@/components/use-visible-wineries'
import { MAP_TILE_URL } from '@/lib/map-tiles'
import { MAX_PINS, type MapView } from '@/lib/map/view'
import type { WineryPin } from '@/lib/supabase/wineries'

// Lucide's `Wine` icon (ISC, lucide-react 1.21.0) as a plain SVG string:
// Leaflet's divIcon takes HTML, and rendering the React component to a string
// would pull react-dom/server into the map chunk for one static icon.
const WINE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/>' +
  '<path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/></svg>'

// A gold "wax seal" built from theme tokens (styled in globals.css) instead of
// Leaflet's blue PNG pin, so markers follow light/dark mode and no marker
// images load from a CDN.
const markerIcon = L.divIcon({
  className: 'winery-marker',
  html: WINE_ICON_SVG,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -16],
})

interface WineryMarkerProps {
  winery: WineryPin
  lng: number
  onPopupOpen: (id: string, lng: number) => void
  onPopupClose: () => void
}

// Memoized because re-rendering an open popup makes Leaflet pan the map back to
// it, and that move would trigger the next render.
const WineryMarker = memo(function WineryMarker({ winery, lng, onPopupOpen, onPopupClose }: WineryMarkerProps) {
  const position = useMemo((): [number, number] => [winery.lat, lng], [winery.lat, lng])
  const moreWines = winery.wineCount - winery.wines.length

  return (
    <Marker
      position={position}
      icon={markerIcon}
      title={winery.name}
      eventHandlers={{ popupopen: () => onPopupOpen(winery.id, lng), popupclose: onPopupClose }}
    >
      <Popup>
        <div className="space-y-1">
          <p className="font-semibold">{winery.name}</p>
          {(winery.region || winery.country) && (
            <p className="text-sm text-muted-foreground">
              {[winery.region, winery.country].filter(Boolean).join(', ')}
            </p>
          )}
          {winery.wines.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {winery.wines.map((wine) => (
                <li key={wine.vintageId}>
                  <Link href={`/wines/${wine.vintageId}`} className="text-gold-text underline">
                    {wine.label}
                  </Link>
                </li>
              ))}
              {moreWines > 0 && (
                <li>
                  <Link href={`/wines?q=${encodeURIComponent(winery.name)}`} className="text-gold-text underline">
                    {moreWines} more
                  </Link>
                </li>
              )}
            </ul>
          )}
        </div>
      </Popup>
    </Marker>
  )
})

interface WineryMapProps {
  wineries: WineryPin[]
  bounds: MapView
}

export function WineryMap({ wineries, bounds }: WineryMapProps) {
  const [map, setMap] = useState<L.Map | null>(null)
  const { pins, drawnLongitude, isCapped, failed, onPopupOpen, onPopupClose } = useVisibleWineries(
    map,
    wineries,
    (bounds.west + bounds.east) / 2
  )

  return (
    <div>
      <MapContainer
        ref={setMap}
        bounds={[
          [bounds.south, bounds.west],
          [bounds.north, bounds.east],
        ]}
        boundsOptions={{ padding: [40, 40], maxZoom: 14 }}
        scrollWheelZoom={false}
        // isolate contains Leaflet's internal z-indexes (400–1000) so map panes
        // and controls can't paint over the fixed BottomNav or dropdown menus.
        className="isolate h-96 w-full rounded-lg"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={MAP_TILE_URL}
        />
        {pins.map((winery) => (
          <WineryMarker
            key={winery.id}
            winery={winery}
            lng={drawnLongitude(winery)}
            onPopupOpen={onPopupOpen}
            onPopupClose={onPopupClose}
          />
        ))}
      </MapContainer>
      <p role="status" className="text-sm text-muted-foreground not-empty:pt-2">
        {failed ? (
          <span className="text-destructive">Couldn&apos;t load wineries here. Move the map to try again.</span>
        ) : (
          isCapped && `Showing ${MAX_PINS} wineries. Zoom in to see more.`
        )}
      </p>
    </div>
  )
}
