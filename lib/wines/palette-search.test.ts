import { describe, expect, it } from 'vitest'
import { matchesAllWords, normalizeQuery, WINE_SEARCH_MAX_LENGTH } from '@/lib/wines/palette-search'

describe('matchesAllWords', () => {
  const wine = 'Kim Crawford Rosé Château X 2022 rosé'

  it.each(['', 'kim 2022', '2022 KIM', 'rose', 'rosé', 'chateau', '  kim   craw '])('matches %j', (query) => {
    expect(matchesAllWords(query, wine)).toBe(true)
  })

  it.each(['kim 2021', 'kmi', '%', 'kim_crawford'])('does not match %j', (query) => {
    expect(matchesAllWords(query, wine)).toBe(false)
  })
})

describe('normalizeQuery', () => {
  it('collapses spacing and caps the length', () => {
    expect(normalizeQuery('  kim \t 2022 ')).toBe('kim 2022')
    expect(normalizeQuery('a'.repeat(500))).toHaveLength(WINE_SEARCH_MAX_LENGTH)
  })
})
