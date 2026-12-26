import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formData } from '@/lib/test-form-data'
import { isUuid, parseWantToTryFields, WANT_TO_TRY_NOTE_MAX, WANT_TO_TRY_TEXT_MAX } from './form'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-06-15T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('parseWantToTryFields', () => {
  it('needs only a name, and stores blanks as null', () => {
    expect(parseWantToTryFields(formData({ name: ' Sancerre ', winery: '  ' }))).toEqual({
      ok: true,
      fields: {
        wine_name: 'Sancerre',
        winery: null,
        vintage: null,
        wine_type: null,
        region: null,
        country: null,
        source: null,
        note: null,
      },
    })
  })

  it('rejects a blank name', () => {
    expect(parseWantToTryFields(formData({ name: '   ' })).ok).toBe(false)
  })

  it.each([
    ['name', WANT_TO_TRY_TEXT_MAX],
    ['winery', WANT_TO_TRY_TEXT_MAX],
    ['region', WANT_TO_TRY_TEXT_MAX],
    ['country', WANT_TO_TRY_TEXT_MAX],
    ['source', WANT_TO_TRY_TEXT_MAX],
    ['note', WANT_TO_TRY_NOTE_MAX],
  ])('limits %s to %i characters', (key, max) => {
    expect(parseWantToTryFields(formData({ name: 'Sancerre', [key]: 'a'.repeat(max) })).ok).toBe(true)
    expect(parseWantToTryFields(formData({ name: 'Sancerre', [key]: 'a'.repeat(max + 1) })).ok).toBe(false)
  })

  it('checks the optional vintage and type', () => {
    expect(parseWantToTryFields(formData({ name: 'Sancerre', vintage: '2022', type: 'rosé' }))).toMatchObject({
      ok: true,
      fields: { vintage: 2022, wine_type: 'rosé' },
    })
    expect(parseWantToTryFields(formData({ name: 'Sancerre', vintage: '2028' })).ok).toBe(false)
    expect(parseWantToTryFields(formData({ name: 'Sancerre', type: 'orange' })).ok).toBe(false)
  })
})

it('recognizes UUIDs only', () => {
  expect(isUuid('0c2c9d85-253f-49b7-94fd-f4f56ec4dfc2')).toBe(true)
  expect(isUuid('0c2c9d85-253f-49b7-94fd-f4f56ec4dfc2 or 1=1')).toBe(false)
  expect(isUuid(null)).toBe(false)
})
