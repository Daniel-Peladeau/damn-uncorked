export const SITE_NAME = 'DamnUncorked'
export const SITE_DESCRIPTION =
  'A private wine journal for tracking, rating, and rediscovering the bottles you love.'

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL (host only, no protocol) on every
// deployment, so preview builds still point link previews at production.
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return new URL(host ? `https://${host}` : 'http://localhost:3000')
}
