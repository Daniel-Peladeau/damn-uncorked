export const MAP_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

// For the Content-Security-Policy's img-src. Leaflet's `{s}` stands for a
// subdomain, which CSP writes as a wildcard.
export function tileOrigin(tileUrl: string): string {
  return new URL(tileUrl.replace('{s}', '*')).origin
}
