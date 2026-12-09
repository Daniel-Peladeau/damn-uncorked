import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { EditWineForm } from './EditWineForm'
import { WineBreadcrumbLabel } from '@/components/layout/BreadcrumbLabels'
import { logError } from '@/lib/log'
import { getWineTitle } from '@/lib/supabase/wine-title'

interface EditWinePageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: EditWinePageProps): Promise<Metadata> {
  const { id } = await params
  const title = await getWineTitle(id)
  return { title: `Edit ${title}` }
}

export default async function EditWinePage({ params }: EditWinePageProps) {
  const { id } = await params
  const supabase = await createClient()

  // This edits the shared `wines`/`wineries`/`wine_grapes` rows behind this
  // vintage, not a personal review — proxy.ts already gates the route to
  // signed-in users, and per CLAUDE.md/#63 either allowed user can edit any
  // wine's details, so no per-user ownership check is needed here.
  const { data: vintage, error: vintageError } = await supabase
    .from('wine_vintages')
    .select(
      `
      id,
      vintage_year,
      wines (
        name,
        wine_type,
        wineries ( name, region, country ),
        wine_grapes ( grapes ( name ) )
      )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (vintageError) {
    logError('Failed to load wine vintage for edit form', vintageError, { vintageId: id })
    throw new Error('Failed to load wine details.')
  }

  if (!vintage || !vintage.wines) {
    notFound()
  }

  const wine = vintage.wines
  const winery = wine.wineries
  const grapeNames = wine.wine_grapes.map((wg) => wg.grapes.name)

  return (
    <>
      <WineBreadcrumbLabel vintageId={vintage.id} name={wine.name} vintageYear={vintage.vintage_year} />
      <EditWineForm
        vintageId={vintage.id}
        initialValues={{
          name: wine.name,
          winery: winery?.name ?? '',
          type: wine.wine_type,
          region: winery?.region ?? '',
          country: winery?.country ?? '',
          vintage: vintage.vintage_year,
          grapes: grapeNames.join(', '),
        }}
      />
    </>
  )
}
