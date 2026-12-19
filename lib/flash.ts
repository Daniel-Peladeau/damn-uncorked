// One-shot success messages carried across a server-action redirect (#138).
// The cookie only ever holds one of these fixed keys, never user content;
// the client looks the text up here and ignores anything it doesn't know.
export const FLASH_COOKIE = 'du_flash'

export const FLASH_MESSAGES = {
  'wine-added': 'Wine added',
  'wine-updated': 'Wine updated',
  'review-saved': 'Review saved',
} as const

export type FlashKey = keyof typeof FLASH_MESSAGES

export function isFlashKey(value: string): value is FlashKey {
  return Object.hasOwn(FLASH_MESSAGES, value)
}
