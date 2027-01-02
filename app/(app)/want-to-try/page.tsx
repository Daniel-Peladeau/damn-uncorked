import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { getWantToTryPage } from '@/lib/supabase/want-to-try'
import { QuickAddForm } from './QuickAddForm'
import { WantToTryList } from './WantToTryList'

export const metadata: Metadata = { title: 'Want to Try' }

export default async function WantToTryPage() {
  const firstPage = await getWantToTryPage()

  return (
    <div className="space-y-8">
      <PageHeader
        title="Want to Try"
        description="Bottles you've spotted but haven't opened yet. Everyone here shares this list."
      />
      <div className="max-w-3xl space-y-8">
        <QuickAddForm />
        <WantToTryList firstPage={firstPage} />
      </div>
    </div>
  )
}
