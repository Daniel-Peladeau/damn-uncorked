'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { toast } from 'sonner'
import { FLASH_COOKIE, FLASH_MESSAGES, isFlashKey } from '@/lib/flash'

// Shows the success toast a server action left in the flash cookie before
// redirecting (#138). Every such redirect changes the pathname, so checking
// on each pathname change is enough; the cookie is cleared straight away so a
// refresh or back-navigation doesn't show it again.
export function FlashToast() {
  const pathname = usePathname()

  useEffect(() => {
    const match = document.cookie.split('; ').find((part) => part.startsWith(`${FLASH_COOKIE}=`))
    if (!match) return

    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`
    const key = decodeURIComponent(match.slice(FLASH_COOKIE.length + 1))
    if (isFlashKey(key)) toast.success(FLASH_MESSAGES[key])
  }, [pathname])

  return null
}
