import { describe, expect, it } from 'vitest'
import { mergePins, nearestLongitude, normalizeView, WHOLE_WORLD } from '@/lib/map/view'

const view = (west: number, east: number) => ({ west, south: -40, east, north: 50 })

describe('normalizeView', () => {
  it('leaves an ordinary view alone', () => {
    expect(normalizeView(view(-10, 20))).toEqual(view(-10, 20))
  })

  it.each([
    ['east past the date line', view(170, 190), view(170, -170)],
    ['west past the date line', view(-190, -170), view(170, -170)],
    ['a full turn around the world', view(350, 380), view(-10, 20)],
    ['two turns the other way', view(-730, -700), view(-10, 20)],
  ])('handles %s', (_label, input, expected) => {
    expect(normalizeView(input)).toEqual(expected)
  })

  it('treats a view wider than the world as the whole world', () => {
    expect(normalizeView({ west: -300, south: -95, east: 300, north: 95 })).toEqual(WHOLE_WORLD)
  })

  it.each([
    null,
    undefined,
    'view',
    {},
    { west: '1', south: 0, east: 2, north: 3 },
    { west: NaN, south: 0, east: 2, north: 3 },
    { west: 0, south: 0, east: Infinity, north: 3 },
    { west: 5, south: 0, east: 2, north: 3 },
    { west: 0, south: 5, east: 2, north: 3 },
  ])('rejects %j', (input) => {
    expect(normalizeView(input)).toBeNull()
  })
})

describe('nearestLongitude', () => {
  it.each([
    [10, 0, 10],
    [-175, 178, 185],
    [175, -178, -185],
    [10, 725, 730],
  ])('draws %d near a center of %d at %d', (lng, center, expected) => {
    expect(nearestLongitude(lng, center)).toBe(expected)
  })
})

describe('mergePins', () => {
  const [a, b, c] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  it('keeps the open pin unchanged and takes everything else from the new results', () => {
    expect(mergePins([a, b], [c], 'a')).toEqual([c, a])
    expect(mergePins([a, b], [{ id: 'a' }, c], 'a')).toEqual([c, a])
    expect(mergePins([a, b], [{ id: 'a' }, c], 'a')[1]).toBe(a)
    expect(mergePins([a, b], [c], null)).toEqual([c])
    expect(mergePins([b], [c], 'a')).toEqual([c])
  })
})
