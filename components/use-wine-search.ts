'use client'

import { useEffect, useState } from 'react'
import { loadWineIndex } from '@/app/(app)/actions'
import type { WineIndexEntry } from '@/lib/supabase/wine-index'
import { matchesAllWords, normalizeQuery, WINE_SEARCH_LIMIT } from '@/lib/wines/palette-search'

const TYPING_PAUSE_MS = 200

export type WineSearchStatus = 'searching' | 'done' | 'failed'

interface WineSearch {
  search: string
  setSearch: (value: string) => void
  wines: WineIndexEntry[]
  status: WineSearchStatus
  hasMore: boolean
}

// The command palette's wine search, run on the server (GitHub issue #174).
export function useWineSearch(open: boolean): WineSearch {
  const [search, setSearch] = useState('')
  const [loaded, setLoaded] = useState<{ query: string; wines: WineIndexEntry[] } | null>(null)
  const [failedQuery, setFailedQuery] = useState<string | null>(null)
  const query = normalizeQuery(search)

  // Each open starts with an empty search. Adjusted during render so the old
  // text is never painted.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setSearch('')
  }

  // Also refetches on every open, so a bottle logged since the last one shows up.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const timer = setTimeout(
      () => {
        loadWineIndex(query)
          .then((wines) => {
            if (cancelled) return
            setLoaded({ query, wines })
            setFailedQuery(null)
          })
          .catch(() => {
            if (!cancelled) setFailedQuery(query)
          })
      },
      query === '' ? 0 : TYPING_PAUSE_MS
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [open, query])

  const isCurrent = loaded?.query === query
  // Until the reply arrives, narrow the previous results here, so pressing
  // Enter early can't open a wine that doesn't match what was typed.
  const wines = isCurrent
    ? loaded.wines
    : (loaded?.wines ?? []).filter((wine) =>
        matchesAllWords(query, [wine.name, wine.winery, wine.vintage ?? '', wine.type].join(' '))
      )

  return {
    search,
    setSearch,
    wines,
    status: failedQuery === query ? 'failed' : isCurrent ? 'done' : 'searching',
    hasMore: isCurrent && wines.length >= WINE_SEARCH_LIMIT,
  }
}
