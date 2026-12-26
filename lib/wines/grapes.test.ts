import { expect, it } from 'vitest'
import { parseGrapeNames } from './grapes'

it.each([
  ['Riesling', ['Riesling']],
  ['Cabernet Sauvignon, Merlot, and Petit Verdot', ['Cabernet Sauvignon', 'Merlot', 'Petit Verdot']],
  ['Cabernet Sauvignon, Merlot and Petit Verdot', ['Cabernet Sauvignon', 'Merlot', 'Petit Verdot']],
  ['Riesling & Gewürztraminer', ['Riesling', 'Gewürztraminer']],
  ['Riesling&Pinot Gris', ['Riesling', 'Pinot Gris']],
  ['Grand Noir', ['Grand Noir']],
  ['Merlot, merlot, MERLOT', ['Merlot']],
  [' , Syrah,, ', ['Syrah']],
  [' , and & ', []],
])('parses %j', (raw, expected) => {
  expect(parseGrapeNames(raw)).toEqual(expected)
})
