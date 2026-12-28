'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { loadWineriesInView } from '@/app/(app)/map/actions'
import { MAX_PINS, mergePins, nearestLongitude } from '@/lib/map/view'
import type { WineryPin } from '@/lib/supabase/wineries'

const SETTLE_MS = 300

type OpenPin = { id: string; lng: number }

interface VisibleWineries {
  pins: WineryPin[]
  drawnLongitude: (pin: WineryPin) => number
  isCapped: boolean
  failed: boolean
  onPopupOpen: (id: string, lng: number) => void
  onPopupClose: () => void
}

// The pins for whatever part of the map is showing. When the first load already
// holds every winery, moving the map never asks the server for more.
export function useVisibleWineries(
  map: LeafletMap | null,
  initialPins: WineryPin[],
  initialCenterLng: number
): VisibleWineries {
  const [pins, setPins] = useState(initialPins)
  const [isCapped, setIsCapped] = useState(initialPins.length >= MAX_PINS)
  const [centerLng, setCenterLng] = useState(initialCenterLng)
  const [failed, setFailed] = useState(false)
  // The ref is the same value for load(), which runs outside of rendering.
  const [openPin, setOpenPin] = useState<OpenPin | null>(null)
  const openPinRef = useRef<OpenPin | null>(null)
  const hasEveryWinery = initialPins.length < MAX_PINS

  useEffect(() => {
    if (!map) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let latest = 0

    async function load(target: LeafletMap): Promise<void> {
      const request = ++latest
      const bounds = target.getBounds()
      try {
        const next = await loadWineriesInView({
          west: bounds.getWest(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          north: bounds.getNorth(),
        })
        if (request !== latest) return
        setPins((current) => mergePins(current, next, openPinRef.current?.id ?? null))
        setIsCapped(next.length >= MAX_PINS)
        setFailed(false)
      } catch {
        if (request === latest) setFailed(true)
      }
    }

    const onMoveEnd = (): void => {
      setCenterLng(map.getCenter().lng)
      if (hasEveryWinery) return
      clearTimeout(timer)
      timer = setTimeout(() => void load(map), SETTLE_MS)
    }

    map.on('moveend', onMoveEnd)
    return () => {
      map.off('moveend', onMoveEnd)
      clearTimeout(timer)
      latest = -1
    }
  }, [map, hasEveryWinery])

  const changeOpenPin = useCallback((pin: OpenPin | null): void => {
    openPinRef.current = pin
    setOpenPin(pin)
  }, [])
  const onPopupOpen = useCallback((id: string, lng: number) => changeOpenPin({ id, lng }), [changeOpenPin])
  const onPopupClose = useCallback(() => changeOpenPin(null), [changeOpenPin])

  return {
    pins,
    // A pin stays put while its popup is open: moving it makes Leaflet pan the
    // map back to the popup.
    drawnLongitude: (pin) => (pin.id === openPin?.id ? openPin.lng : nearestLongitude(pin.lng, centerLng)),
    isCapped,
    failed,
    onPopupOpen,
    onPopupClose,
  }
}
