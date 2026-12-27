'use client'

import { useEffect, type Dispatch, type SetStateAction } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Plus, Wine as WineIcon } from 'lucide-react'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  aboutNavItem,
  addWineHref,
  primaryNavItems,
  profileNavItem,
  wantToTryNavItem,
} from '@/components/layout/nav-items'
import { useSignOut } from '@/components/layout/use-sign-out'
import { useRestoreFocus } from '@/components/use-restore-focus'
import { useWineSearch } from '@/components/use-wine-search'
import { matchesAllWords, WINE_SEARCH_LIMIT, WINE_SEARCH_MAX_LENGTH } from '@/lib/wines/palette-search'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: Dispatch<SetStateAction<boolean>>
}

const pages = [...primaryNavItems, wantToTryNavItem, aboutNavItem, profileNavItem]

const WINE_VALUE_PREFIX = 'wine:'

// Wines arrive already matched by useWineSearch; pages and actions are matched
// here. cmdk's default scorer matches scattered letters, which is too noisy.
function filterItems(value: string, search: string, keywords?: string[]): number {
  if (value.startsWith(WINE_VALUE_PREFIX)) return 1
  return matchesAllWords(search.trim(), (keywords ?? []).join(' ')) ? 1 : 0
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter()
  const signOut = useSignOut()
  const { search, setSearch, wines, status, hasMore } = useWineSearch(open)
  useRestoreFocus(open)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        onOpenChange((isOpen) => !isOpen)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onOpenChange])

  function run(action: () => void) {
    onOpenChange(false)
    action()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Jump to a page or a wine"
    >
      <Command filter={filterItems}>
        <CommandInput
          placeholder="Search pages and wines…"
          value={search}
          onValueChange={setSearch}
          maxLength={WINE_SEARCH_MAX_LENGTH}
        />
        <CommandList className="max-h-[min(24rem,50dvh)]">
          {status === 'done' && <CommandEmpty>No results.</CommandEmpty>}

          <CommandGroup heading="Pages">
            {pages.map(({ href, label, icon: Icon }) => (
              <CommandItem key={href} value={href} keywords={[label]} onSelect={() => run(() => router.push(href))}>
                <Icon />
                {label}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandGroup heading="Wines">
            {/* Keyed by position, not id: cmdk loses the highlight when new
                results replace every row, and Enter would then do nothing. */}
            {wines.map((wine, index) => {
              const detail = [wine.winery, wine.vintage].filter(Boolean).join(' · ')
              return (
                <CommandItem
                  key={index}
                  value={`${WINE_VALUE_PREFIX}${index}`}
                  onSelect={() => run(() => router.push(`/wines/${wine.id}`))}
                >
                  <WineIcon />
                  <span className="min-w-0 flex-1 truncate">
                    {wine.name}
                    {detail && <span className="text-muted-foreground"> — {detail}</span>}
                  </span>
                  <span className="text-xs capitalize text-muted-foreground">{wine.type}</span>
                </CommandItem>
              )
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem value="add-wine" keywords={['Add wine', 'new', 'log']} onSelect={() => run(() => router.push(addWineHref))}>
              <Plus />
              Add wine
            </CommandItem>
            <CommandItem value="sign-out" keywords={['Sign out', 'log out']} onSelect={() => run(() => void signOut())}>
              <LogOut />
              Sign out
            </CommandItem>
          </CommandGroup>
        </CommandList>
        {/* Outside the list: cmdk reorders the list's contents while filtering */}
        <p role="status" className="px-3 text-sm text-muted-foreground not-empty:py-2">
          {status === 'searching' && wines.length === 0 && 'Searching wines…'}
          {status === 'failed' && <span className="text-destructive">Couldn&apos;t load wines.</span>}
          {hasMore && `Showing the ${WINE_SEARCH_LIMIT} newest. Type more to narrow them down.`}
        </p>
      </Command>
    </CommandDialog>
  )
}
