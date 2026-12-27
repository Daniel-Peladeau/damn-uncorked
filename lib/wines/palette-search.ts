import { foldDiacritics } from '@/lib/utils'

// The database function search_wine_index applies the same limits and the same
// matching rule. Keep them in step.
export const WINE_SEARCH_MAX_LENGTH = 100
export const WINE_SEARCH_LIMIT = 20

function normalize(value: string): string {
  return foldDiacritics(value.toLowerCase())
}

// Collapses spacing, so "kim " and "kim" count as the same search.
export function normalizeQuery(value: string): string {
  return value.slice(0, WINE_SEARCH_MAX_LENGTH).trim().replace(/\s+/g, ' ')
}

// Every typed word must appear somewhere in the text, ignoring case and
// accents, so "kim 2022" and "rose" (→ rosé) work.
export function matchesAllWords(query: string, text: string): boolean {
  const haystack = normalize(text)
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}
