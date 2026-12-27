import { describe, expect, it } from 'vitest'
import { compareNewestFirst, fetchAllById } from '@/lib/export/pages'

const makeRows = (count: number) => Array.from({ length: count }, (_, i) => ({ id: String(i).padStart(6, '0') }))

function pagedSource(rows: { id: string }[], serverCap: number) {
  return async (afterId: string | null) =>
    rows
      .filter(({ id }) => afterId === null || id > afterId)
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .slice(0, serverCap)
}

describe('fetchAllById', () => {
  it.each([0, 1, 499, 500, 501, 1000, 1001, 2345])('returns all %i rows exactly once', async (count) => {
    const rows = makeRows(count)
    expect(await fetchAllById(pagedSource(rows, 500))).toEqual(rows)
  })

  it('stays complete when the server caps pages below the requested size', async () => {
    const rows = makeRows(1234)
    expect(await fetchAllById(pagedSource(rows, 100))).toEqual(rows)
  })

  it('does not skip or repeat rows when others are added and deleted mid-export', async () => {
    const rows = makeRows(1200)
    let calls = 0
    const result = await fetchAllById(async (afterId) => {
      if (++calls === 2) {
        rows.shift()
        rows.push({ id: '000100a' })
      }
      return pagedSource(rows, 500)(afterId)
    })
    expect(result.map(({ id }) => id)).toEqual(makeRows(1200).map(({ id }) => id))
  })

  it('fails instead of returning a partial result when a later page fails', async () => {
    const source = pagedSource(makeRows(1200), 500)
    const failing = async (afterId: string | null) => {
      if (afterId !== null) throw new Error('down')
      return source(afterId)
    }
    await expect(fetchAllById(failing)).rejects.toThrow('down')
  })
})

describe('compareNewestFirst', () => {
  it('sorts by tasted date, then created date, with undated reviews last', () => {
    const row = (id: string, tasted_on: string | null, created_at: string | null) => ({ id, tasted_on, created_at })
    const sorted = [
      row('undated', null, '2026-12-01T00:00:00+00:00'),
      row('older', '2026-01-01', '2026-12-01T00:00:00+00:00'),
      row('whole-second', '2026-02-01', '2026-02-01T10:00:00+00:00'),
      row('fraction', '2026-02-01', '2026-02-01T10:00:00.12+00:00'),
      row('longer-fraction', '2026-02-01', '2026-02-01T10:00:00.123+00:00'),
    ].sort(compareNewestFirst)
    expect(sorted.map(({ id }) => id)).toEqual(['longer-fraction', 'fraction', 'whole-second', 'older', 'undated'])
  })
})
