import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fetchWinePhotoPatch } from './wine-photo'

vi.mock('next/cache', () => ({ unstable_cache: (run: () => unknown) => run }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ rpc: () => ({ abortSignal: async () => ({ data: 0, error: null }) }) }),
}))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it.each([
  ['the front image', { products: [{ image_front_url: 'front', image_url: 'any' }] }, 'front'],
  ['any image without a front one', { products: [{ image_url: 'any' }] }, 'any'],
  ['nothing when the product has no image', { products: [{}] }, null],
  ['nothing when there is no product', { products: [] }, null],
  ['nothing for an unexpected reply', { error: 'busy' }, null],
])('uses %s', async (_name, body, expected) => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)))
  expect(await fetchWinePhotoPatch('Oberon', 'Merlot')).toEqual({ label_image_url: expected })
})

it('gives up without throwing when the service refuses', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('busy', { status: 429 })))
  expect(await fetchWinePhotoPatch('Oberon', 'Merlot')).toEqual({ label_image_url: null })
})
