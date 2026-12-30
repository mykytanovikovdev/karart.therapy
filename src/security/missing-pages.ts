import { ui } from '../content/ui.ru'
import { pagePaths, SEND_REQUEST_PATH } from '../lib/paths'

import { clientKey } from './client-key'

const PAUSE_SECONDS = 60

/** Neighbours in a mobile network share an address, so these stay open whatever one of them does. */
const ALWAYS_OPEN = new Set<string>([...Object.values(pagePaths), SEND_REQUEST_PATH])
const isAlwaysOpen = (path: string) => ALWAYS_OPEN.has(path) || path.startsWith('/img/')

/** Until when an address waits. Every instance of the Worker learns it from its own first refusal. */
const waiting = new Map<string, number>()

function pause(key: string, now: number): void {
  for (const [other, until] of waiting) if (until <= now) waiting.delete(other)
  waiting.set(key, now + PAUSE_SECONDS * 1000)
}

/**
 * Whether the answer had to be made anew. A page that exists is made once and stored, a missing one every
 * time. The status alone does not tell: `If-None-Match` turns a 404 into a 304.
 */
function wasMissing({ status, headers }: Response): boolean {
  const cache = headers.get('x-nextjs-cache')
  return cache === null ? status === 404 : cache === 'MISS'
}

interface Visit {
  request: Request
  limiter: RateLimit
  isSignedIn: () => Promise<boolean>
  open: () => Promise<Response>
}

/**
 * Somebody who keeps asking for pages that do not exist gets a refusal without rendering:
 * docs/security.md, "Invented addresses".
 */
export async function limitMissingPages({
  request,
  limiter,
  isSignedIn,
  open,
}: Visit): Promise<Response> {
  if (isAlwaysOpen(new URL(request.url).pathname)) return open()

  const key = clientKey(request.headers.get('cf-connecting-ip') ?? '')
  if ((waiting.get(key) ?? 0) > Date.now() && !(await isSignedIn())) {
    return new Response(ui.tooManyRequests, {
      status: 429,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'retry-after': String(PAUSE_SECONDS),
        'cache-control': 'no-store',
      },
    })
  }

  const response = await open()
  if (wasMissing(response)) {
    try {
      if (!(await limiter.limit({ key })).success) pause(key, Date.now())
    } catch (error) {
      console.error('Missing pages are not counted', error)
    }
  }
  return response
}
