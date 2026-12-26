import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formData } from '@/lib/test-form-data'
import { parseWineFields } from './form'

const valid = {
  name: ' White Blend ',
  winery: 'Silk & Spice',
  region: 'Lisboa',
  country: 'Portugal',
  type: 'white',
  vintage: '2023',
  grapes: 'Arinto and Bical',
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-06-15T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('parseWineFields', () => {
  it('trims and converts a valid form', () => {
    expect(parseWineFields(formData(valid))).toEqual({
      ok: true,
      fields: {
        name: 'White Blend',
        wineryName: 'Silk & Spice',
        region: 'Lisboa',
        country: 'Portugal',
        type: 'white',
        vintageYear: 2023,
        grapeNames: ['Arinto', 'Bical'],
      },
    })
  })

  it.each(Object.keys(valid))('requires %s', (key) => {
    expect(parseWineFields(formData({ ...valid, [key]: '  ' }))).toEqual({
      ok: false,
      error: 'Please fill in all required fields.',
    })
  })

  it.each(['1900', '2027'])('accepts vintage %s', (vintage) => {
    expect(parseWineFields(formData({ ...valid, vintage })).ok).toBe(true)
  })

  it.each(['1899', '2028', '2e3', '2023.5', 'NV'])('rejects vintage %s', (vintage) => {
    expect(parseWineFields(formData({ ...valid, vintage }))).toEqual({
      ok: false,
      error: 'Please enter a valid vintage year.',
    })
  })

  it('rejects an unknown type and a grape list with no names', () => {
    expect(parseWineFields(formData({ ...valid, type: 'orange' })).ok).toBe(false)
    expect(parseWineFields(formData({ ...valid, grapes: ', and' })).ok).toBe(false)
  })
})
