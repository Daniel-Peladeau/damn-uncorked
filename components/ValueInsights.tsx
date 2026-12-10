import Link from 'next/link'
import { WineTypeBadge } from '@/components/WineTypeBadge'
import { WINE_TYPE_STYLES } from '@/components/wine-type-styles'
import { formatPrice } from '@/lib/reviews/purchase'
import { MIN_PRICED_REVIEWS, type ValueInsights as Insights } from '@/lib/supabase/queries'

// Price-based dashboard insights (#135). Hidden until there are enough priced
// reviews to say something, so a new account never sees an empty card.
export function ValueInsights({ insights }: { insights: Insights }) {
  const { currency, maxPrice, pricedCount, averageSpend, spendByType, bestValue } = insights
  if (pricedCount < MIN_PRICED_REVIEWS || averageSpend === null) return null

  const cap = formatPrice(maxPrice, currency)

  return (
    <section aria-labelledby="value-heading">
      <h2 id="value-heading" className="mb-6 text-2xl font-bold text-foreground">
        Value
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-sm text-muted-foreground">Best under {cap}</h3>
          {bestValue.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Nothing you&apos;ve scored cost {cap} or less yet.
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-border">
              {bestValue.map((wine) => (
                <li key={wine.vintageId}>
                  <Link
                    href={`/wines/${wine.vintageId}`}
                    className="flex items-center justify-between gap-4 rounded-md py-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">
                        {wine.vintageYear ? `${wine.vintageYear} ` : ''}
                        {wine.name}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                        <WineTypeBadge type={wine.type} />
                        {wine.winery && <span className="truncate">{wine.winery}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-semibold text-foreground">{wine.overall}/10</div>
                      <div className="text-sm text-muted-foreground">
                        {formatPrice(wine.price, currency)}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-sm text-muted-foreground">Average per bottle</h3>
          <div className="mt-2 text-3xl font-bold text-foreground">
            {formatPrice(Math.round(averageSpend * 100) / 100, currency)}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Across {pricedCount} priced {pricedCount === 1 ? 'bottle' : 'bottles'}
          </p>
          <table className="mt-4 w-full text-sm">
            <caption className="sr-only">Average price by wine type</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className="pb-2 text-left font-normal">Type</th>
                <th scope="col" className="pb-2 text-right font-normal">Bottles</th>
                <th scope="col" className="pb-2 text-right font-normal">Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {spendByType.map((row) => (
                <tr key={row.type}>
                  <th scope="row" className="py-2 text-left font-medium text-foreground">
                    {WINE_TYPE_STYLES[row.type].label}
                  </th>
                  <td className="py-2 text-right text-muted-foreground">{row.count}</td>
                  <td className="py-2 text-right text-foreground">
                    {formatPrice(Math.round(row.average * 100) / 100, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
