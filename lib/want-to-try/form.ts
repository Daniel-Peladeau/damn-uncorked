// Validation for the Want to Try quick-add form (#141). Only the wine name is
// required — the point is to jot a bottle down in a few seconds. Limits
// mirror the want_to_try table's check constraints, so a direct call to the
// server action fails here with a readable message rather than at the DB.
import type { WineType } from '@/lib/types/wine'
import { isWineType } from '@/lib/wines/form'
import { getTrimmedString, parseCanonicalInteger } from '@/lib/reviews/validation'

export const WANT_TO_TRY_TEXT_MAX = 200
export const WANT_TO_TRY_NOTE_MAX = 1000

export type WantToTryFields = {
  wine_name: string
  winery: string | null
  vintage: number | null
  wine_type: WineType | null
  region: string | null
  country: string | null
  source: string | null
  note: string | null
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Ids arrive from the URL or a form field, so check the shape before handing
// one to Postgres (which would otherwise reject it with a 22P02 error).
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

function optionalText(formData: FormData, key: string): string | null {
  const value = getTrimmedString(formData, key)
  return value.length > 0 ? value : null
}

export function parseWantToTryFields(
  formData: FormData
): { ok: true; fields: WantToTryFields } | { ok: false; error: string } {
  const wineName = getTrimmedString(formData, 'name')
  if (!wineName) return { ok: false, error: 'Please enter a wine name.' }

  const winery = optionalText(formData, 'winery')
  const region = optionalText(formData, 'region')
  const country = optionalText(formData, 'country')
  const source = optionalText(formData, 'source')
  const note = optionalText(formData, 'note')

  const tooLong = [wineName, winery, region, country, source].some(
    (value) => value !== null && value.length > WANT_TO_TRY_TEXT_MAX
  )
  if (tooLong) return { ok: false, error: `Please keep each field under ${WANT_TO_TRY_TEXT_MAX} characters.` }
  if (note !== null && note.length > WANT_TO_TRY_NOTE_MAX) {
    return { ok: false, error: `Please keep the note under ${WANT_TO_TRY_NOTE_MAX} characters.` }
  }

  let vintage: number | null = null
  const vintageRaw = getTrimmedString(formData, 'vintage')
  if (vintageRaw) {
    vintage = parseCanonicalInteger(vintageRaw)
    if (vintage === null || vintage < 1900 || vintage > new Date().getFullYear() + 1) {
      return { ok: false, error: 'Please enter a valid vintage year.' }
    }
  }

  let wineType: WineType | null = null
  const typeRaw = getTrimmedString(formData, 'type')
  if (typeRaw) {
    if (!isWineType(typeRaw)) return { ok: false, error: 'Please select a valid wine type.' }
    wineType = typeRaw
  }

  return {
    ok: true,
    fields: { wine_name: wineName, winery, vintage, wine_type: wineType, region, country, source, note },
  }
}
