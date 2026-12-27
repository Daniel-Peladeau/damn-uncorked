import { describe, expect, it } from 'vitest'
import { streamText } from '@/lib/export/stream'

describe('streamText', () => {
  it('delivers text over 4.5 MB unchanged, including the BOM and split characters', async () => {
    const text = `\uFEFF${'rosé 🍷,'.repeat(500_000)}`
    const bytes = new Uint8Array(await new Response(streamText(text)).arrayBuffer())
    expect(bytes.length).toBeGreaterThan(4.5 * 1024 * 1024)
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) === text).toBe(true)
  })

  it('handles empty text', async () => {
    expect(await new Response(streamText('')).text()).toBe('')
  })
})
