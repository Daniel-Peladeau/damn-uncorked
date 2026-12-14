import type { Metadata } from 'next'
import { getWantToTryEntry } from '@/lib/supabase/want-to-try'
import { AddWineForm } from './AddWineForm'

export const metadata: Metadata = { title: 'Add Wine' }

// ?fromList=<id> pre-fills the form from a Want to Try entry (#141). A
// missing, malformed or already-removed id just gives an empty form.
export default async function AddWinePage({
  searchParams,
}: {
  searchParams: Promise<{ fromList?: string | string[] }>
}) {
  const { fromList } = await searchParams
  const entry = typeof fromList === 'string' ? await getWantToTryEntry(fromList) : null

  return <AddWineForm fromList={entry} />
}
