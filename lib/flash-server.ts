import { cookies } from 'next/headers'
import { FLASH_COOKIE, type FlashKey } from '@/lib/flash'

// Call just before redirect() in a server action. Not httpOnly because
// FlashToast reads it in the browser; it's a fixed key with a short life.
export async function setFlash(key: FlashKey): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(FLASH_COOKIE, key, {
    maxAge: 30,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false,
  })
}
