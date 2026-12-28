/** Open by design: the browser sends it to Cloudflare. In development it is a test one that always passes. */
export const TURNSTILE_SITE =
  process.env.NODE_ENV === 'development' ? '1x00000000000000000000AA' : '0x4AAAAAAHFrYKkRE6Ph0qha'
export const TURNSTILE_ACTION = 'booking'
