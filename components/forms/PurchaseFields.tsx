import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CURRENCIES, DEFAULT_CURRENCY, todayInAppTimeZone } from '@/lib/reviews/purchase'

type PurchaseDefaults = {
  price_paid?: number | string | null
  currency?: string | null
  purchase_location?: string | null
  tasted_on?: string | null
}

// Optional price / where bought / date tasted, shared by the Add Wine form
// and the review form. Field names match what lib/reviews/validation.ts's
// parseReviewFields reads. `defaults` is the existing review when editing;
// without one (a new review) the date starts at today. An existing review
// with no date stays blank rather than being given one it never had.
export function PurchaseFields({ defaults }: { defaults?: PurchaseDefaults | null }) {
  const today = todayInAppTimeZone()
  const tastedOnDefault = defaults ? (defaults.tasted_on ?? '') : today

  return (
    <>
      <div className="grid grid-cols-[1fr_auto] gap-4">
        <div className="space-y-2">
          <Label htmlFor="pricePaid">Price Paid</Label>
          <Input
            id="pricePaid"
            name="pricePaid"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="e.g., 24.99"
            defaultValue={defaults?.price_paid ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select name="currency" defaultValue={defaults?.currency ?? DEFAULT_CURRENCY}>
            <SelectTrigger id="currency" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="purchaseLocation">Where Bought</Label>
          <Input
            id="purchaseLocation"
            name="purchaseLocation"
            placeholder="e.g., SAQ"
            maxLength={200}
            defaultValue={defaults?.purchase_location ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tastedOn">Date Tasted</Label>
          <Input id="tastedOn" name="tastedOn" type="date" max={today} defaultValue={tastedOnDefault} />
        </div>
      </div>
    </>
  )
}
