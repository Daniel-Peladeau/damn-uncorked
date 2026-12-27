import { expect, it } from 'vitest'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { config } from '@/proxy'

const needsSignIn = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })

it.each([
  '/',
  '/auth/signin',
  '/robots.txt',
  '/opengraph-image',
  '/manifest.webmanifest',
  '/apple-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-maskable-512.png',
])('leaves %s public', (url) => {
  expect(needsSignIn(url)).toBe(false)
})

it.each([
  '/dashboard',
  '/wines',
  '/map',
  '/profile',
  '/api/export',
  '/api/geocode',
  '/authenticate',
  '/icons',
  '/icons/',
  '/icons/secret',
  '/icons/icon-192.png/wines',
  '/icons/../wines',
  '/manifest.webmanifest/wines',
  '/apple-icon.png/wines',
  '/apple-iconXpng',
])('requires sign-in for %s', (url) => {
  expect(needsSignIn(url)).toBe(true)
})
