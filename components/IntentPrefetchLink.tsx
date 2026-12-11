'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

// A <Link> that upgrades to a full prefetch once the user shows intent
// (hover, focus, touch). Before that it keeps the default prefetch, which for
// a dynamic route stops at its loading.tsx skeleton. Having the whole page
// ready by the time of the click lets the wine card → detail view transition
// (#139) pair up instead of the skeleton rendering first — without fully
// prefetching every card that scrolls into view.
// Pattern from node_modules/next/dist/docs/01-app/02-guides/prefetching.md.
export function IntentPrefetchLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  const [active, setActive] = useState(false)

  return (
    <Link
      {...props}
      prefetch={active ? true : null}
      onMouseEnter={(e) => {
        setActive(true)
        onMouseEnter?.(e)
      }}
      onFocus={(e) => {
        setActive(true)
        onFocus?.(e)
      }}
      onTouchStart={(e) => {
        setActive(true)
        onTouchStart?.(e)
      }}
    />
  )
}
