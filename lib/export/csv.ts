// Minimal RFC 4180 CSV writer for the data export (GitHub issue #144).
// Pure: no Supabase, no Node APIs, so it runs in any route or script.

export type CellValue = string | number | boolean | null

// A cell starting with one of these is read as a formula by Excel, Numbers and
// Google Sheets (CSV formula injection). Tab and CR are included because some
// spreadsheet apps strip them and then evaluate what follows.
const FORMULA_TRIGGERS = /^[=+\-@\t\r]/

export function toCsvCell(value: CellValue): string {
  if (value === null) return ''
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  // Numbers come from typed DB columns, never user text, so they can't carry
  // a formula; leaving them bare keeps them numeric in the spreadsheet.
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''

  const text = FORMULA_TRIGGERS.test(value) ? `'${value}` : value
  // `;` is quoted too: Excel in semicolon-delimiter locales would otherwise
  // split the cell there and could start the next one with a formula.
  return /[",;\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// The leading BOM makes Excel read the file as UTF-8 (otherwise "rosé" turns
// into mojibake); Numbers and Google Sheets ignore it.
export function toCsv(header: readonly string[], rows: readonly CellValue[][]): string {
  const lines = [header, ...rows].map((row) => row.map(toCsvCell).join(','))
  return `﻿${lines.join('\r\n')}\r\n`
}

export function exportFilename(date: Date): string {
  return `damnuncorked-${date.toISOString().slice(0, 10)}.csv`
}
