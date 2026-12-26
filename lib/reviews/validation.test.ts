import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formData } from '@/lib/test-form-data'
import { INVALID_RATINGS_ERROR, parseCanonicalInteger, parseReviewFields } from './validation'

const ratings = { appearance: '3', nose: '4', palate: '5', finish: '1', value: '2', overall: '10' }
const parse = (extra: Record<string, string> = {}) => parseReviewFields(formData({ ...ratings, ...extra }))

beforeEach(() => {
  vi.useFakeTimers()
  // 02:00 UTC on the 16th is still the 15th in Toronto.
  vi.setSystemTime(new Date('2026-06-16T02:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

it.each(['5e0', '5.0', '0x5', '+5', ' 5', '', 'five'])('parseCanonicalInteger rejects %j', (raw) => {
  expect(parseCanonicalInteger(raw)).toBeNull()
})

describe('parseReviewFields', () => {
  it('accepts ratings alone and stores the rest as empty', () => {
    expect(parse({ currency: 'USD' })).toEqual({
      ok: true,
      fields: {
        appearance: 3,
        nose: 4,
        palate: 5,
        finish: 1,
        value: 2,
        overall: 10,
        tasting_notes: null,
        food_pairing: null,
        occasion: null,
        would_buy_again: false,
        price_paid: null,
        currency: null,
        purchase_location: null,
        tasted_on: null,
      },
    })
  })

  it('accepts a full form', () => {
    const result = parse({
      tastingNotes: ' Crisp ',
      wouldBuyAgain: 'on',
      pricePaid: '24.99',
      currency: 'CAD',
      purchaseLocation: 'SAQ',
      tastedOn: '2026-06-15',
    })
    expect(result).toMatchObject({
      ok: true,
      fields: {
        tasting_notes: 'Crisp',
        would_buy_again: true,
        price_paid: 24.99,
        currency: 'CAD',
        purchase_location: 'SAQ',
        tasted_on: '2026-06-15',
      },
    })
  })

  it.each([
    ['appearance', '0'],
    ['nose', '6'],
    ['palate', ''],
    ['finish', '3.5'],
    ['value', '-1'],
    ['overall', '11'],
  ])('rejects %s of %j', (key, value) => {
    expect(parse({ [key]: value })).toEqual({ ok: false, error: INVALID_RATINGS_ERROR })
  })

  it.each(['0', '99999.99', '24.5'])('accepts price %s', (pricePaid) => {
    expect(parse({ pricePaid, currency: 'USD' }).ok).toBe(true)
  })

  it.each(['-1', '1.999', '1e3', '100000', '$5'])('rejects price %s', (pricePaid) => {
    expect(parse({ pricePaid, currency: 'USD' }).ok).toBe(false)
  })

  it('needs a known currency when there is a price', () => {
    expect(parse({ pricePaid: '10', currency: 'XYZ' }).ok).toBe(false)
    expect(parse({ pricePaid: '10' }).ok).toBe(false)
  })

  it('limits where bought to 200 characters', () => {
    expect(parse({ purchaseLocation: 'a'.repeat(200) }).ok).toBe(true)
    expect(parse({ purchaseLocation: 'a'.repeat(201) }).ok).toBe(false)
  })

  it.each(['2026-06-16', '2026-02-30', '2026-6-1', 'yesterday'])('rejects date tasted %s', (tastedOn) => {
    expect(parse({ tastedOn }).ok).toBe(false)
  })
})
