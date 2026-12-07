import { isCurrency, todayInAppTimeZone } from './purchase'

// Shared by every server action that accepts review-field form data
// (wine entry, review create/edit) — kept in one place so the validation
// rules (and the reasoning behind them) can't drift between the two.

export function getTrimmedString(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

// Number("5e0") === 5 and Number.isInteger(5) === true, so a plain
// Number()+isInteger check accepts scientific notation and other
// non-canonical numeric strings. Server actions are entrypoints reachable
// directly (not just through the UI's constrained inputs), so parsing is
// restricted to a canonical integer string before converting.
export function parseCanonicalInteger(raw: string): number | null {
  if (!/^-?\d+$/.test(raw)) return null
  return Number(raw)
}

// The <Select> options in the UI already constrain ratings to 1-5/1-10, but
// server actions are reachable directly (not just through that UI), so the
// range/integer check has to be enforced here too.
export function getRating(formData: FormData, key: string, min: number, max: number): number | null {
  const raw = getTrimmedString(formData, key)
  if (raw.length === 0) return null
  const parsed = parseCanonicalInteger(raw)
  if (parsed === null || parsed < min || parsed > max) return null
  return parsed
}

function getOptionalText(formData: FormData, key: string): string | null {
  const value = getTrimmedString(formData, key)
  return value.length > 0 ? value : null
}

export const INVALID_RATINGS_ERROR = 'Please provide valid ratings (1–5 for each category, 1–10 for overall).'

// Keys match the `reviews` columns, so the result spreads straight into an
// insert/upsert.
export type ReviewFields = {
  appearance: number
  nose: number
  palate: number
  finish: number
  value: number
  overall: number
  tasting_notes: string | null
  food_pairing: string | null
  occasion: string | null
  would_buy_again: boolean
  price_paid: number | null
  currency: string | null
  purchase_location: string | null
  tasted_on: string | null
}

const MAX_PRICE = 100_000
const MAX_LOCATION_LENGTH = 200

type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

// Canonical decimal only (no sign, exponent or more than 2 decimals), for
// the same reason as parseCanonicalInteger: the action is reachable without
// the UI's number input.
function parsePrice(raw: string): ParseResult<number | null> {
  if (raw.length === 0) return { ok: true, value: null }
  if (!/^\d+(\.\d{1,2})?$/.test(raw) || Number(raw) >= MAX_PRICE) {
    return { ok: false, error: 'Price must be an amount of 0 or more with up to 2 decimals.' }
  }
  return { ok: true, value: Number(raw) }
}

function parseTastedOn(raw: string): ParseResult<string | null> {
  if (raw.length === 0) return { ok: true, value: null }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  // Round-trip through Date.UTC to reject impossible dates like 2026-02-30.
  const date = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null
  if (!date || date.toISOString().slice(0, 10) !== raw) {
    return { ok: false, error: 'Please enter a valid date tasted.' }
  }
  // Both are YYYY-MM-DD, so string comparison orders them correctly.
  if (raw > todayInAppTimeZone()) {
    return { ok: false, error: "Date tasted can't be in the future." }
  }
  return { ok: true, value: raw }
}

// Fails with INVALID_RATINGS_ERROR if any rating is missing or out of range,
// or with a field-specific message for a bad price/currency/location/date.
// A form without an `occasion` field yields null for it.
export function parseReviewFields(
  formData: FormData
): { ok: true; fields: ReviewFields } | { ok: false; error: string } {
  const appearance = getRating(formData, 'appearance', 1, 5)
  const nose = getRating(formData, 'nose', 1, 5)
  const palate = getRating(formData, 'palate', 1, 5)
  const finish = getRating(formData, 'finish', 1, 5)
  const value = getRating(formData, 'value', 1, 5)
  const overall = getRating(formData, 'overall', 1, 10)

  if (
    appearance === null ||
    nose === null ||
    palate === null ||
    finish === null ||
    value === null ||
    overall === null
  ) {
    return { ok: false, error: INVALID_RATINGS_ERROR }
  }

  const price = parsePrice(getTrimmedString(formData, 'pricePaid'))
  if (!price.ok) return price

  // Only meaningful alongside a price; without one it's just the select's
  // default, so it isn't stored.
  let currency: string | null = null
  if (price.value !== null) {
    const rawCurrency = getTrimmedString(formData, 'currency')
    if (!isCurrency(rawCurrency)) {
      return { ok: false, error: 'Please choose a valid currency.' }
    }
    currency = rawCurrency
  }

  const purchaseLocation = getOptionalText(formData, 'purchaseLocation')
  if (purchaseLocation !== null && purchaseLocation.length > MAX_LOCATION_LENGTH) {
    return { ok: false, error: `Where bought must be ${MAX_LOCATION_LENGTH} characters or fewer.` }
  }

  const tastedOn = parseTastedOn(getTrimmedString(formData, 'tastedOn'))
  if (!tastedOn.ok) return tastedOn

  return {
    ok: true,
    fields: {
      appearance,
      nose,
      palate,
      finish,
      value,
      overall,
      tasting_notes: getOptionalText(formData, 'tastingNotes'),
      food_pairing: getOptionalText(formData, 'foodPairing'),
      occasion: getOptionalText(formData, 'occasion'),
      would_buy_again: formData.get('wouldBuyAgain') === 'on',
      price_paid: price.value,
      currency,
      purchase_location: purchaseLocation,
      tasted_on: tastedOn.value,
    },
  }
}
