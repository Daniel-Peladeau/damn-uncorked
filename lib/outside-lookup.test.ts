import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { outsideLookup } from './outside-lookup'

const { cache, reserve } = vi.hoisted(() => ({ cache: new Map<string, unknown>(), reserve: vi.fn() }))

// Like the real one: the function's source is part of the key, and a call that
// throws stores nothing.
vi.mock('next/cache', () => ({
  unstable_cache: (run: () => Promise<unknown>, keyParts: string[]) => async () => {
    const key = [run.toString(), ...keyParts].join('|')
    if (!cache.has(key)) cache.set(key, await run())
    return cache.get(key)
  },
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    rpc: (name: string, args: unknown) => ({ abortSignal: () => reserve(name, args) }),
  }),
}))

beforeEach(() => {
  cache.clear()
  reserve.mockReset().mockResolvedValue({ data: 0, error: null })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('outsideLookup', () => {
  it('reuses a result, ignoring case and spacing, without a second reservation', async () => {
    const request = vi.fn(async (query: string) => query)
    expect(await outsideLookup('nominatim', 'Napa  Valley', request)).toBe('Napa  Valley')
    expect(await outsideLookup('nominatim', ' napa valley', request)).toBe('Napa  Valley')
    expect(request).toHaveBeenCalledTimes(1)
    expect(reserve).toHaveBeenCalledTimes(1)
    expect(reserve).toHaveBeenCalledWith('reserve_lookup', { p_provider: 'nominatim' })
  })

  it('keeps its own source out of the key, since bundles minify it differently', async () => {
    await outsideLookup('nominatim', 'Napa', async () => 1)
    expect([...cache.keys()][0]).toMatch(/^function \(\) \{ \[native code\] \}\|/)
  })

  it('keeps services apart, and keeps typed text out of the cache key', async () => {
    await outsideLookup('nominatim', 'Oberon', async () => 1)
    expect(await outsideLookup('open-food-facts', 'Oberon', async () => 2)).toBe(2)
    expect([...cache.keys()].join()).not.toMatch(/oberon/i)
  })

  it('waits as long as the reservation says', async () => {
    vi.useFakeTimers()
    reserve.mockResolvedValue({ data: 1100, error: null })
    const request = vi.fn(async () => 'found')
    const result = outsideLookup('nominatim', 'Napa', request)
    await vi.advanceTimersByTimeAsync(1099)
    expect(request).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(await result).toBe('found')
  })

  it.each([
    ['the service is busy', { data: null, error: null }],
    ['the reservation fails', { data: null, error: { code: '42501', message: 'denied', details: '' } }],
  ])('skips the request when %s, and tries again next time', async (_name, reservation) => {
    reserve.mockResolvedValueOnce(reservation)
    const request = vi.fn(async () => 'found')
    expect(await outsideLookup('nominatim', 'Napa', request)).toBeNull()
    expect(request).not.toHaveBeenCalled()
    expect(await outsideLookup('nominatim', 'Napa', request)).toBe('found')
  })

  it('does not remember a failed request', async () => {
    const request = vi.fn(async () => 'found').mockRejectedValueOnce(new TypeError('fetch failed'))
    expect(await outsideLookup('nominatim', 'Napa', request)).toBeNull()
    expect(await outsideLookup('nominatim', 'Napa', request)).toBe('found')
  })
})
