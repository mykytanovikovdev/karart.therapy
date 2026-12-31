import { TURNSTILE_ACTION } from '@/lib/requests/turnstile-widget'

interface Verdict {
  success: boolean
  action?: string
  hostname?: string
}

const isDevelopment = process.env.NODE_ENV === 'development'
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
/** Public: https://developers.cloudflare.com/turnstile/troubleshooting/testing/ */
const TEST_SECRET = '1x0000000000000000000000000000000AA'
const MAX_TOKEN_LENGTH = 2048
const TIMEOUT = 5 * 1000

/** A token from another page or another site does not count. The test keys name neither. */
const isOurs = ({ action, hostname }: Verdict) =>
  isDevelopment ||
  (action === TURNSTILE_ACTION && hostname === new URL(process.env.SERVER_URL).hostname)

/** Whether Cloudflare Turnstile takes the sender for a person. Any failure means no. */
export async function isHuman(token: string, address: string): Promise<boolean> {
  const secret = isDevelopment ? TEST_SECRET : process.env.TURNSTILE_SECRET_KEY
  if (!secret || !token || token.length > MAX_TOKEN_LENGTH) return false

  try {
    const response = await fetch(process.env.TURNSTILE_VERIFY_URL ?? VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: address }),
      signal: AbortSignal.timeout(TIMEOUT),
    })
    const verdict = await response.json<Verdict>()
    return verdict.success && isOurs(verdict)
  } catch (error) {
    console.error('Turnstile does not answer', error instanceof Error ? error.name : '')
    return false
  }
}
