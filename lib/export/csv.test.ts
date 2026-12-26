import { expect, it } from 'vitest'
import { exportFilename, toCsv, toCsvCell } from './csv'

it.each([
  [null, ''],
  [true, 'yes'],
  [false, 'no'],
  [-5, '-5'],
  [Number.NaN, ''],
  ['Rosé', 'Rosé'],
  ['Merlot, Syrah', '"Merlot, Syrah"'],
  ['Merlot; Syrah', '"Merlot; Syrah"'],
  ['a "big" red', '"a ""big"" red"'],
  ['line one\nline two', '"line one\nline two"'],
])('writes %j', (value, expected) => {
  expect(toCsvCell(value)).toBe(expected)
})

it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\t=1'])('stops %j running as a formula', (value) => {
  expect(toCsvCell(value)).toBe(`'${value}`)
})

it('quotes a formula that also contains a separator', () => {
  expect(toCsvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`)
})

it('writes a byte order mark, the header and CRLF line endings', () => {
  expect(toCsv(['Wine', 'Overall'], [['Rosé', 8]])).toBe('\uFEFFWine,Overall\r\nRosé,8\r\n')
})

it('names the file by date', () => {
  expect(exportFilename(new Date('2026-12-26T10:00:00Z'))).toBe('damnuncorked-2026-12-26.csv')
})
