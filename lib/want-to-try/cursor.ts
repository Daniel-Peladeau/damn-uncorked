// Keyset cursor for the Want to Try list: the last row's position in its
// newest-first order (created_at, id). It round-trips through the "Load more"
// server action, so it is checked again on the way back in; the query puts
// both parts into a PostgREST filter string.
import { isUuid } from './form'

export type WantToTryCursor = { createdAt: string; id: string }

// Kept as the text Postgres returned, since a Date would drop the microseconds.
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?\+00:00$/

export function encodeCursor({ createdAt, id }: WantToTryCursor): string {
  return Buffer.from(JSON.stringify([createdAt, id])).toString('base64url')
}

export function decodeCursor(value: unknown): WantToTryCursor | null {
  if (typeof value !== 'string' || value.length > 200) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
  } catch {
    return null
  }

  if (!Array.isArray(parsed) || parsed.length !== 2) return null
  const [createdAt, id] = parsed as unknown[]
  if (typeof createdAt !== 'string' || !TIMESTAMP_PATTERN.test(createdAt) || !isUuid(id)) return null
  return { createdAt, id }
}
