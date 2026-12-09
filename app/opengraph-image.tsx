import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Cellar Journal dark palette (app/globals.css), as hex because Satori doesn't
// read CSS variables. Generic copy only: this image is public and shared by
// every route, so it must never show wine names or other user data.
const CHARCOAL = '#171311'
const CREAM = '#EFE8DC'
const GOLD = '#C9A96A'
const MUTED = '#ADA194'

export default function OpengraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          background: CHARCOAL,
          color: CREAM,
          border: `12px solid ${GOLD}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: GOLD }} />
          <div style={{ fontSize: 36, letterSpacing: 6, color: GOLD, textTransform: 'uppercase' }}>
            DamnUncorked
          </div>
        </div>
        <div style={{ width: 120, height: 3, background: GOLD, margin: '40px 0' }} />
        <div style={{ fontSize: 76, lineHeight: 1.1, maxWidth: 900 }}>
          Rate it. Remember it. Drink better.
        </div>
        <div style={{ fontSize: 32, color: MUTED, marginTop: 32, maxWidth: 900 }}>
          A private wine journal for whites, rosés and sparkling.
        </div>
      </div>
    ),
    size
  )
}
