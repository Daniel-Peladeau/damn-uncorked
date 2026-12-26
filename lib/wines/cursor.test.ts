import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from './cursor'

const id = '0c2c9d85-253f-49b7-94fd-f4f56ec4dfc2'
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

describe('wine list cursor', () => {
  it.each(['8', '-1798245215.340175', '0'])('round-trips sort key %s exactly', (sortKey) => {
    const cursor = { sortNull: false, sortKey, id }
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor)
  })

  it.each([
    ['not a string', 42],
    ['undefined', undefined],
    ['not JSON', 'zzzz'],
    ['too long', 'a'.repeat(201)],
    ['not an array', encode({ id })],
    ['wrong length', encode([false, '1'])],
    ['non-boolean null flag', encode(['false', '1', id])],
    ['numeric sort key', encode([false, 1, id])],
    ['exponent sort key', encode([false, '1e5', id])],
    ['SQL in the sort key', encode([false, '1; drop table wines', id])],
    ['malformed id', encode([false, '1', 'not-a-uuid'])],
    ['extra text after the id', encode([false, '1', `${id}x`])],
  ])('rejects a tampered cursor: %s', (_name, value) => {
    expect(decodeCursor(value)).toBeNull()
  })
})
