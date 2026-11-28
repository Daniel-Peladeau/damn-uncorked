// Keyset cursor for the wine list: the last row's position in search_wines'
// ORDER BY (sort_null, sort_key, id). Opaque to the client — it round-trips
// through the "Load more" server action and is re-validated on the way back
// in, so a tampered cursor just restarts at the first page.

export type WineCursor = { sortNull: boolean; sortKey: string; id: string }

// sort_key is a Postgres numeric rendered as text (kept as a string so the
// microsecond epochs used by "recent" stay exact).
const NUMERIC_PATTERN = /^-?\d{1,20}(\.\d{1,12})?$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function encodeCursor(cursor: WineCursor): string {
  return Buffer.from(JSON.stringify([cursor.sortNull, cursor.sortKey, cursor.id])).toString('base64url')
}

export function decodeCursor(value: unknown): WineCursor | null {
  if (typeof value !== 'string' || value.length > 200) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
  } catch {
    return null
  }

  if (!Array.isArray(parsed) || parsed.length !== 3) return null
  const [sortNull, sortKey, id] = parsed as unknown[]

  if (
    typeof sortNull !== 'boolean' ||
    typeof sortKey !== 'string' ||
    !NUMERIC_PATTERN.test(sortKey) ||
    typeof id !== 'string' ||
    !UUID_PATTERN.test(id)
  ) {
    return null
  }

  return { sortNull, sortKey, id }
}
