'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

// A <Link> that prefetches nothing until the user shows intent (hover, focus,
// touch), then fetches the whole page. The default would fetch the route's
// loading state for every card that scrolls into view, and each of those runs
// the proxy and the app layout on the server (#175). Having the page ready by
// the time of the click lets the wine card → detail view transition (#139)
// pair up instead of the skeleton rendering first.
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
      prefetch={active}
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
