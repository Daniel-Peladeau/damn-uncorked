import { describe, expect, it } from 'vitest'
import { formatPrice, formatPurchaseLine, formatTastedOn, todayInAppTimeZone } from './purchase'

it('uses the Toronto date, not the UTC date', () => {
  expect(todayInAppTimeZone(new Date('2026-06-16T02:00:00Z'))).toBe('2026-06-15')
  expect(todayInAppTimeZone(new Date('2026-06-16T12:00:00Z'))).toBe('2026-06-16')
})

it('formats prices, hiding empty cents', () => {
  expect(formatPrice(24, 'USD')).toBe('$24')
  expect(formatPrice(24.5, 'USD')).toBe('$24.50')
  expect(formatPrice(24, 'EUR')).toBe('€24')
  expect(formatPrice(24, null)).toBe('$24')
  expect(formatPrice(24.5, 'not a code')).toBe('24.50 not a code')
})

it('does not shift the date tasted', () => {
  expect(formatTastedOn('2026-11-30')).toBe('Nov 30, 2026')
})

describe('formatPurchaseLine', () => {
  const empty = { price_paid: null, currency: null, purchase_location: null, tasted_on: null }

  it('joins what is there and skips the rest', () => {
    expect(
      formatPurchaseLine({ price_paid: '24.00', currency: 'USD', purchase_location: 'SAQ', tasted_on: '2026-11-30' })
    ).toBe('$24 · SAQ · Nov 30, 2026')
    expect(formatPurchaseLine({ ...empty, purchase_location: 'SAQ' })).toBe('SAQ')
    expect(formatPurchaseLine({ ...empty, price_paid: 0 })).toBe('$0')
  })

  it('returns null when everything is empty', () => {
    expect(formatPurchaseLine(empty)).toBeNull()
  })
})
