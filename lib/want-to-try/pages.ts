// Keeps the loaded Want to Try rows in step with the server. Every add or
// remove re-renders the page with a new first page, while the rows after it
// live only in the browser.

type Row = { id: string; created_at: string }

export type EntryPage<Entry extends Row> = { entries: Entry[]; nextCursor: string | null }

// Newest first, as the server sorts. Comparing the timestamps as text is safe:
// they are all UTC, and "+00:00" sorts before a longer fraction's next digit.
function isAfter(row: Row, other: Row): boolean {
  if (row.created_at !== other.created_at) return row.created_at < other.created_at
  return row.id < other.id
}

// Adds the next page. A page fetched from an outdated position is ignored, since
// appending it could leave a gap.
export function appendPage<Entry extends Row>(
  loaded: EntryPage<Entry>,
  fetchedFrom: string,
  page: EntryPage<Entry>
): EntryPage<Entry> {
  if (loaded.nextCursor !== fetchedFrom) return loaded
  const seen = new Set(loaded.entries.map(({ id }) => id))
  return {
    entries: [...loaded.entries, ...page.entries.filter(({ id }) => !seen.has(id))],
    nextCursor: page.nextCursor,
  }
}

// Takes in a new first page without losing the rows loaded after it. Within the
// stretch it covers the first page is right, so rows missing from it are gone.
export function replaceFirstPage<Entry extends Row>(
  loaded: EntryPage<Entry>,
  first: EntryPage<Entry>
): EntryPage<Entry> {
  const last = first.entries.at(-1)
  if (!last || first.nextCursor === null) return first

  // With nothing in common there may be unseen rows in between: start over.
  const firstIds = new Set(first.entries.map(({ id }) => id))
  if (!loaded.entries.some(({ id }) => firstIds.has(id))) return first

  const rest = loaded.entries.filter((entry) => isAfter(entry, last))
  if (rest.length === 0) return first
  return { entries: [...first.entries, ...rest], nextCursor: loaded.nextCursor }
}

export function removeEntry<Entry extends Row>(loaded: EntryPage<Entry>, id: string): EntryPage<Entry> {
  return { ...loaded, entries: loaded.entries.filter((entry) => entry.id !== id) }
}
