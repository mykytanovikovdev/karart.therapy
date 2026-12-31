interface Header {
  key: string
  value: string
}

/** Checks that a request comes from a person, see docs/request-form.md. */
const TURNSTILE = 'https://challenges.cloudflare.com'

/** The player of a video, see docs/event-pages.md. */
const YOUTUBE = 'https://www.youtube-nocookie.com'

/** Why 'unsafe-inline' stays: docs/security.md. */
function contentSecurityPolicy(isDevelopment: boolean): string {
  // The development server reloads code with eval() and a WebSocket.
  const devScript = isDevelopment ? " 'unsafe-eval'" : ''
  const devConnect = isDevelopment ? ' ws:' : ''

  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${TURNSTILE}${devScript}`,
    `frame-src 'self' ${TURNSTILE} ${YOUTUBE}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self'${devConnect}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function securityHeaders(isDevelopment: boolean): Header[] {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(isDevelopment) },
    { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(), payment=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ]
}
