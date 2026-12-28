import { describe, expect, it } from 'vitest'
import { appendPage, removeEntry, replaceFirstPage, type EntryPage } from './pages'

// Rows are numbered by age: row(9) is newer than row(8).
const row = (n: number) => ({ id: `id-${n}`, created_at: `2026-12-27T00:00:0${n}+00:00` })
type Page = EntryPage<ReturnType<typeof row>>
const page = (numbers: number[], nextCursor: string | null): Page => ({ entries: numbers.map(row), nextCursor })

describe('appendPage', () => {
  it('adds the next rows without repeating any', () => {
    expect(appendPage(page([9, 8, 7], 'c7'), 'c7', page([7, 6], null))).toEqual(page([9, 8, 7, 6], null))
  })

  it('ignores a page fetched from an outdated position', () => {
    const loaded = page([9, 8], 'c8')
    expect(appendPage(loaded, 'c5', page([4, 3], 'c3'))).toBe(loaded)
  })
})

describe('replaceFirstPage', () => {
  it('keeps later rows when a new entry pushes one off the first page', () => {
    expect(replaceFirstPage(page([8, 7, 6, 5], 'c5'), page([9, 8], 'c8'))).toEqual(page([9, 8, 7, 6, 5], 'c5'))
  })

  it('drops a removed row and does not repeat the one that moved up', () => {
    expect(replaceFirstPage(page([9, 8, 7, 6], 'c6'), page([9, 7], 'c7'))).toEqual(page([9, 7, 6], 'c6'))
  })

  it('stays at the end of the list when everything was already loaded', () => {
    expect(replaceFirstPage(page([8, 7, 6], null), page([9, 8], 'c8'))).toEqual(page([9, 8, 7, 6], null))
  })

  it('moves the cursor on when only the first page was loaded', () => {
    expect(replaceFirstPage(page([9, 8], 'c8'), page([9, 7], 'c7'))).toEqual(page([9, 7], 'c7'))
  })

  it.each([
    ['the whole list fits on it', page([9, 8], null)],
    ['the list is empty', page([], null)],
  ])('uses only the first page when %s', (_label, first) => {
    expect(replaceFirstPage(page([9, 8, 7, 6], 'c6'), first)).toEqual(first)
  })

  it('starts over when rows may be missing in between', () => {
    expect(replaceFirstPage(page([3, 2, 1], null), page([9, 8], 'c8'))).toEqual(page([9, 8], 'c8'))
  })

  it('orders rows saved at the same moment by id, and short fractions before longer ones', () => {
    const at = (id: string, fraction: string) => ({ id, created_at: `2026-12-27T00:00:00${fraction}+00:00` })
    const [a, b, c, d] = [at('b', '.123'), at('a', '.123'), at('z', '.12'), at('z2', '')]
    const loaded = { entries: [a, b, c, d], nextCursor: null }
    expect(replaceFirstPage(loaded, { entries: [a], nextCursor: 'x' })).toEqual(loaded)
  })
})

it('removeEntry drops one row and keeps the position', () => {
  expect(removeEntry(page([9, 8, 7], 'c7'), 'id-8')).toEqual(page([9, 7], 'c7'))
})
