import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from './cursor'

const id = '0c2c9d85-253f-49b7-94fd-f4f56ec4dfc2'
const createdAt = '2026-12-27T01:02:03.123456+00:00'
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

describe('want-to-try cursor', () => {
  it.each([createdAt, '2026-12-27T01:02:03.1+00:00', '2026-12-27T01:02:03+00:00'])('round-trips %s exactly', (time) => {
    expect(decodeCursor(encodeCursor({ createdAt: time, id }))).toEqual({ createdAt: time, id })
  })

  it.each([
    ['not a string', 42],
    ['undefined', undefined],
    ['not JSON', 'zzzz'],
    ['too long', 'a'.repeat(201)],
    ['not an array', encode({ createdAt, id })],
    ['wrong length', encode([createdAt])],
    ['a filter in the time', encode([`${createdAt}",id.neq."`, id])],
    ['not a time', encode(['yesterday', id])],
    ['malformed id', encode([createdAt, 'not-a-uuid'])],
    ['a filter in the id', encode([createdAt, `${id}),or(id.neq.0`])],
  ])('rejects a tampered cursor: %s', (_name, value) => {
    expect(decodeCursor(value)).toBeNull()
  })
})
