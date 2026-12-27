import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { EXPORT_HEADER, getExportRows } from '@/lib/supabase/export'
import { exportFilename, toCsv, type CellValue } from '@/lib/export/csv'
import { streamText } from '@/lib/export/stream'
import { logError } from '@/lib/log'

export const dynamic = 'force-dynamic'

// Downloads every review as CSV (GitHub issue #144). proxy.ts already
// redirects signed-out requests; the session and allowlist checks here are
// defense-in-depth, since this route hands out the whole dataset at once.
export async function GET(): Promise<Response> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: allowed, error: allowlistError } = await supabase
    .from('allowed_users')
    .select('email')
    .eq('email', user.email)
    .maybeSingle()

  // Fail closed on a lookup error, as /auth/callback does.
  if (allowlistError) {
    logError('Allowlist lookup failed for export', allowlistError)
    return NextResponse.json({ error: 'Export failed' }, { status: 500 })
  }
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let rows: CellValue[][]
  try {
    rows = await getExportRows(supabase)
  } catch {
    // Already logged in getExportRows.
    return NextResponse.json({ error: 'Export failed' }, { status: 500 })
  }

  // The whole file is built before streaming starts, so a failure above still
  // returns an error status rather than a truncated download.
  return new Response(streamText(toCsv(EXPORT_HEADER, rows)), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${exportFilename(new Date())}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
