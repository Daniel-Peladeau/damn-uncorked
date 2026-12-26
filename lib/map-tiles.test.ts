import { expect, it } from 'vitest'
import { MAP_TILE_URL, tileOrigin } from './map-tiles'

it.each([
  [MAP_TILE_URL, 'https://tile.openstreetmap.org'],
  ['https://{s}.tiles.example.com/{z}/{x}/{y}{r}.png?key=abc', 'https://*.tiles.example.com'],
])('allows the tile host of %s in the security policy', (url, origin) => {
  expect(tileOrigin(url)).toBe(origin)
})
