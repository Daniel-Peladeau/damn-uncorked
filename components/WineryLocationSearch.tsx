'use client'

import { useRef } from 'react'
import { Loader2, MapPin, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { useLocationSearch, type SearchStatus } from '@/components/use-location-search'

const RESULTS_ID = 'winery-location-results'
const optionId = (index: number) => `${RESULTS_ID}-${index}`

function statusMessage(status: SearchStatus, resultCount: number): string {
  if (status === 'loading') return 'Searching for the location…'
  if (status === 'failed') return "Location search isn't available right now. You can still save the wine."
  if (status === 'done' && resultCount === 0) {
    return "No location match found. We'll try to place a pin automatically after saving."
  }
  if (status === 'done') return `${resultCount} ${resultCount === 1 ? 'match' : 'matches'} found. Choose one below.`
  return "Optional: find it on the map now, or we'll try to place a pin after saving."
}

// Winery location lookup for the Add Wine form (GitHub issue #68): real
// Nominatim results the user can see and confirm before saving. Owns the
// Winery text input itself (so it can combine it with the Region/Country
// text) while `region`/`country` are passed in as plain strings the parent
// form keeps in sync via onChange, without lifting those inputs into
// fully-controlled fields.
//
// Selecting a result sets hidden `wineryLat`/`wineryLng` fields the server
// action reads instead of re-geocoding (lib/geocoding.ts's
// parseSelectedLocation). If nothing is selected, no hidden fields are
// submitted and the best-effort post-save geocode takes over; saving is never
// blocked on this.
export function WineryLocationSearch({
  region,
  country,
  initialWinery,
}: {
  region: string
  country: string
  // Pre-fill from a Want to Try entry (#141).
  initialWinery?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const {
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
  } = useLocationSearch(region, country, initialWinery)
  const isLoading = status === 'loading'

  return (
    <div className="space-y-2">
      <Label htmlFor="winery">Winery *</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          ref={inputRef}
          id="winery"
          name="winery"
          placeholder="e.g., Cloudy Bay"
          required
          autoComplete="off"
          value={winery}
          onChange={(e) => setWinery(e.target.value)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={RESULTS_ID}
          aria-autocomplete="none"
          aria-activedescendant={highlightedIndex >= 0 ? optionId(highlightedIndex) : undefined}
          aria-describedby="winery-location-status"
        />
        <Button
          type="button"
          variant="outline"
          disabled={!canSearch}
          // Not `disabled` while loading: that would drop keyboard focus.
          aria-disabled={isLoading}
          onClick={(event) => {
            // A keyboard press reports detail 0. Arrow keys work from the
            // input, so move there; on touch that would open the keyboard
            // over the results.
            if (event.detail === 0) inputRef.current?.focus()
            void search()
          }}
        >
          {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
          Find location
        </Button>
      </div>

      <p id="winery-location-status" aria-live="polite" className="text-xs text-muted-foreground">
        {selected ? (
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">Location confirmed: {selected.displayName}</span>
          </span>
        ) : (
          statusMessage(status, results.length)
        )}
      </p>

      {results.length > 0 && (
        <ul
          id={RESULTS_ID}
          role="listbox"
          aria-label="Matching locations"
          className="max-h-64 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground"
        >
          {results.map((result, index) => (
            <li
              key={`${result.lat},${result.lng},${result.displayName}`}
              id={optionId(index)}
              role="option"
              aria-selected={index === highlightedIndex}
              onClick={() => handleSelect(result)}
              className={cn(
                'cursor-pointer px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground',
                index === highlightedIndex && 'bg-accent text-accent-foreground'
              )}
            >
              {result.displayName}
            </li>
          ))}
        </ul>
      )}

      {/* Read by createWineEntry (app/(app)/wines/new/actions.ts) via
          lib/geocoding.ts's parseSelectedLocation — present only once a
          result has been picked, so an unconfirmed search falls back to the
          existing best-effort post-save geocode untouched. */}
      {selected && (
        <>
          <input type="hidden" name="wineryLat" value={selected.lat} />
          <input type="hidden" name="wineryLng" value={selected.lng} />
        </>
      )}
    </div>
  )
}
