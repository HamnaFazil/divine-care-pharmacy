import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

/**
 * The browser talks to Supabase directly for sign-in and data, so its origin
 * has to be named in `connect-src`. It is read from the same public variable
 * the app uses, and a missing or unusable value throws here rather than
 * emitting a policy that would block sign-in once it is enforced.
 *
 * HTTPS is required, because the session and the anon key must never travel in
 * clear text. The one exception is a Supabase instance on the same machine
 * during development, where there is no network to intercept.
 */
function supabaseOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL

  if (!raw) {
    throw new Error(
      'next.config.ts: NEXT_PUBLIC_SUPABASE_URL must be set so the Content-Security-Policy-Report-Only header can name the Supabase origin. See .env.example.',
    )
  }

  let url: URL

  try {
    url = new URL(raw)
  } catch {
    throw new Error(
      'next.config.ts: NEXT_PUBLIC_SUPABASE_URL must be an absolute URL, for example https://project.supabase.co.',
    )
  }

  if (url.protocol === 'https:') return url.origin

  const isLoopback =
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.hostname === '[::1]'

  if (isDev && url.protocol === 'http:' && isLoopback) return url.origin

  throw new Error(
    'next.config.ts: NEXT_PUBLIC_SUPABASE_URL must use https. Plain http is accepted only for a loopback host in development.',
  )
}

/**
 * Report-Only: every directive below is reported to the browser console and
 * nothing is blocked, so an incorrect source cannot break sign-in, the toasts
 * or the popups while the policy is observed.
 *
 * `'unsafe-inline'` is required on `script-src` because Next.js emits its
 * streaming payload as inline scripts without a nonce, and nonce-based CSP is
 * incompatible with the Cache Components (PPR) mode this app is built with.
 * It is required on `style-src` because sonner injects a <style> element at
 * runtime and Base UI positioners set inline style attributes, which a nonce
 * cannot cover. `'unsafe-eval'` is development-only.
 *
 * No websocket source is listed: the development HMR socket is opened on the
 * page's own origin, which `'self'` already covers, so no `ws:` entry is needed.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigin()}`,
  "frame-src 'none'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  // Only honoured over HTTPS; ignored on http://localhost.
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains',
  },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  // Report-Only, never the enforcing header: violations are logged for review
  // before anything is blocked. No reporting endpoint is configured.
  { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy },
]

const nextConfig: NextConfig = {
  // Do not advertise the framework version in response headers.
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
      {
        source: '/book/done',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0, must-revalidate' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ]
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
