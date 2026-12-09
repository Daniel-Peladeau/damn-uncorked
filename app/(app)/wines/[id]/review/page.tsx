import type { Metadata } from 'next'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { ReviewForm } from './ReviewForm'
import { WineBreadcrumbLabel } from '@/components/layout/BreadcrumbLabels'
import { logError } from '@/lib/log'
import { getWineTitle } from '@/lib/supabase/wine-title'

interface ReviewPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ReviewPageProps): Promise<Metadata> {
  const { id } = await params
  const title = await getWineTitle(id)
  return { title: `Review ${title}` }
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const user = await getCurrentUser()

  // proxy.ts already gates this route to signed-in users; this is defense
  // in depth (and keeps `user.id` below non-nullable without a cast).
  if (!user) {
    notFound()
  }

  const { data: vintage, error: vintageError } = await supabase
    .from('wine_vintages')
    .select('id, vintage_year, wines ( name )')
    .eq('id', id)
    .maybeSingle()

  if (vintageError) {
    logError('Failed to load wine vintage for review form', vintageError, { vintageId: id })
    throw new Error('Failed to load wine details.')
  }

  if (!vintage || !vintage.wines) {
    notFound()
  }

  const { data: existingReview, error: reviewError } = await supabase
    .from('reviews')
    .select('appearance, nose, palate, finish, value, overall, tasting_notes, food_pairing, occasion, would_buy_again, price_paid, currency, purchase_location, tasted_on')
    .eq('wine_vintage_id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (reviewError) {
    logError('Failed to load existing review for vintage', reviewError, { vintageId: id })
    throw new Error('Failed to load your review.')
  }

  return (
    <>
      <WineBreadcrumbLabel vintageId={id} name={vintage.wines.name} vintageYear={vintage.vintage_year} />
      <ReviewForm
        vintageId={id}
        wineName={vintage.wines.name}
        vintageYear={vintage.vintage_year}
        existingReview={existingReview}
      />
    </>
  )
}
