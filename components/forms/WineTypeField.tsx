import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { WINE_TYPES, type WineType } from '@/lib/types/wine'
import { WINE_TYPE_STYLES } from '@/components/wine-type-styles'

// Shared by the Add Wine, Edit Wine and Want to Try forms. `optional` drops
// the required marker for the Want to Try quick-add, where only the name is
// needed.
export function WineTypeField({ defaultValue, optional = false }: { defaultValue?: WineType; optional?: boolean }) {
  return (
    <div className="space-y-2">
      <Label htmlFor="type">{optional ? 'Type' : 'Type *'}</Label>
      <Select name="type" required={!optional} defaultValue={defaultValue}>
        <SelectTrigger id="type" className="w-full">
          <SelectValue placeholder="Select type" />
        </SelectTrigger>
        <SelectContent>
          {WINE_TYPES.map((wineType) => {
            const { label, icon: Icon } = WINE_TYPE_STYLES[wineType]
            return (
              <SelectItem key={wineType} value={wineType}>
                <Icon aria-hidden="true" />
                {label}
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}
