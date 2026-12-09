import type { MetadataRoute } from 'next'

// Only the landing page and its link-preview image are crawlable (preview
// bots such as Twitterbot honour robots.txt). Everything else is behind
// sign-in and also carries a noindex robots meta tag (app/layout.tsx).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/$', '/opengraph-image'], disallow: '/' },
  }
}
