interface Header {
  key: string
  value: string
}

/**
 * Next.js puts inline scripts into static pages, and a nonce would make every page dynamic, so
 * 'unsafe-inline' stays. The policy still stops scripts, forms, frames and requests that point to
 * other sites, which is what injected code needs to send data away.
 */
function contentSecurityPolicy(isDevelopment: boolean): string {
  // The development server reloads code with eval() and a WebSocket.
  const devScript = isDevelopment ? " 'unsafe-eval'" : ''
  const devConnect = isDevelopment ? ' ws:' : ''

  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${devScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self'${devConnect}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // 'self' and not 'none': the admin panel shows a live preview of the site in a frame.
    "frame-ancestors 'self'",
  ].join('; ')
}

export function securityHeaders(isDevelopment: boolean): Header[] {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(isDevelopment) },
    { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(), payment=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ]
}
