// Pure helpers for exporting more rows than one API response can hold.

type Identified = { id: string }
type Dated = Identified & { tasted_on: string | null; created_at: string | null }

// Reads every row in id order, so a row added or deleted mid-export can't
// make another one repeat or go missing. Stops only on an empty page: Supabase
// cuts responses at the project's "Max rows" without an error, so a short page
// doesn't prove there is nothing left.
export async function fetchAllById<Row extends Identified>(
  fetchPage: (afterId: string | null) => Promise<Row[]>
): Promise<Row[]> {
  const rows: Row[] = []
  let afterId: string | null = null
  for (;;) {
    const page: Row[] = await fetchPage(afterId)
    const last = page.at(-1)
    if (!last) return rows
    rows.push(...page)
    afterId = last.id
  }
}

// Plain comparison, not localeCompare: these are ISO dates and UUIDs, and the
// order shouldn't depend on the server's locale.
function descending(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? 1 : -1
}

// Newest tasting first, undated reviews last.
export function compareNewestFirst(a: Dated, b: Dated): number {
  return (
    descending(a.tasted_on, b.tasted_on) || descending(a.created_at, b.created_at) || descending(a.id, b.id)
  )
}
