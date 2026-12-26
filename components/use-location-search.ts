'use client'

import { useEffect, useRef, useState } from 'react'
import type { GeocodeCandidate } from '@/lib/geocoding'

const MIN_QUERY_LENGTH = 2

export type SearchStatus = 'idle' | 'loading' | 'done' | 'failed'

// State and behavior behind WineryLocationSearch: the /api/geocode lookup for
// the winery name combined with region/country, the results' highlight state,
// and keyboard navigation. Lookups run only when the user asks for one:
// Nominatim's usage policy forbids search-as-you-type (GitHub issue #170).
export function useLocationSearch(region: string, country: string, initialWinery = '') {
  const [winery, setWinery] = useState(initialWinery)
  const [results, setResults] = useState<GeocodeCandidate[]>([])
  const [selected, setSelected] = useState<GeocodeCandidate | null>(null)
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const requestRef = useRef<AbortController | null>(null)

  // Resets everything tied to the previous search the moment the winery,
  // region or country changes, so a stale confirmation or result list never
  // lingers over edited text. Runs during render (React's documented
  // "adjusting state when a prop changes" pattern) so the old results are
  // never painted next to the new text.
  const queryKey = `${winery}\n${region}\n${country}`
  const [prevQueryKey, setPrevQueryKey] = useState(queryKey)
  if (queryKey !== prevQueryKey) {
    setPrevQueryKey(queryKey)
    setSelected(null)
    setResults([])
    setHighlightedIndex(-1)
    setStatus('idle')
  }

  // A reply for the old text must not arrive after the reset above.
  useEffect(() => () => requestRef.current?.abort(), [queryKey])

  const canSearch = winery.trim().length >= MIN_QUERY_LENGTH

  async function search(): Promise<void> {
    if (!canSearch || status === 'loading') return

    const query = [winery, region, country]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ')
    const controller = new AbortController()
    requestRef.current = controller

    setSelected(null)
    setResults([])
    setHighlightedIndex(-1)
    setStatus('loading')

    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      if (!response.ok) throw new Error(`Location search failed: ${response.status}`)
      const data = (await response.json()) as { results?: GeocodeCandidate[] }
      if (controller.signal.aborted) return
      setResults(data.results ?? [])
      setStatus('done')
    } catch {
      if (!controller.signal.aborted) setStatus('failed')
    }
  }

  function handleSelect(candidate: GeocodeCandidate): void {
    setSelected(candidate)
    setResults([])
    setHighlightedIndex(-1)
    setStatus('idle')
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (results.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((index) => (index + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((index) => (index <= 0 ? results.length - 1 : index - 1))
    } else if (event.key === 'Enter' && highlightedIndex >= 0) {
      event.preventDefault()
      handleSelect(results[highlightedIndex])
    } else if (event.key === 'Escape') {
      setResults([])
      setHighlightedIndex(-1)
      setStatus('idle')
    }
  }

  return {
    winery,
    setWinery,
    results,
    selected,
    status,
    canSearch,
    highlightedIndex,
    search,
    handleSelect,
    handleKeyDown,
  }
}
