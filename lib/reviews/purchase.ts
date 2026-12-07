// Price / place / date-tasted helpers shared by the review forms (client),
// the review server actions (via validation.ts) and the wine detail page.
// No server-only imports, so client components can use it.

export const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP'] as const
export type Currency = (typeof CURRENCIES)[number]
export const DEFAULT_CURRENCY: Currency = 'USD'

export function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value)
}

// "Today" is computed in one fixed zone on both server and client: the
// date input's default/max render identically during SSR and hydration,
// and the server's "not in the future" check isn't skewed by running in UTC.
export const APP_TIME_ZONE = 'America/Toronto'

export function todayInAppTimeZone(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD, the same shape as <input type="date">.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function formatPrice(amount: number, currency: string | null): string {
  const whole = Number.isInteger(amount)
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency ?? DEFAULT_CURRENCY,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    // An unrecognized currency code in an old/hand-edited row shouldn't
    // break the page.
    return `${amount.toFixed(whole ? 0 : 2)}${currency ? ` ${currency}` : ''}`
  }
}

// tasted_on is a bare YYYY-MM-DD; formatting it in UTC keeps it from
// shifting a day in zones behind UTC.
export function formatTastedOn(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00Z`))
}

// "$24 · SAQ · Nov 30, 2026", skipping whatever is empty; null when all are.
export function formatPurchaseLine(review: {
  price_paid: number | string | null
  currency: string | null
  purchase_location: string | null
  tasted_on: string | null
}): string | null {
  const parts: string[] = []
  // Postgres numeric can arrive as a string, so coerce before formatting.
  const price = review.price_paid === null ? null : Number(review.price_paid)
  if (price !== null && Number.isFinite(price)) parts.push(formatPrice(price, review.currency))
  if (review.purchase_location) parts.push(review.purchase_location)
  if (review.tasted_on) parts.push(formatTastedOn(review.tasted_on))
  return parts.length > 0 ? parts.join(' · ') : null
}
