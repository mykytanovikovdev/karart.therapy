import { ui } from '../content/ui.ru'
import { pagePaths, SEND_REQUEST_PATH } from '../lib/paths'

import { clientKey } from './client-key'

const PAUSE_SECONDS = 60

/** Neighbours in a mobile network share an address, so these stay open whatever one of them does. */
const ALWAYS_OPEN = new Set<string>([...Object.values(pagePaths), SEND_REQUEST_PATH])

/** Until when an address waits. Every instance of the Worker learns it from its own first refusal. */
const waiting = new Map<string, number>()

function pause(key: string, now: number): void {
  for (const [other, until] of waiting) if (until <= now) waiting.delete(other)
  waiting.set(key, now + PAUSE_SECONDS * 1000)
}

/**
 * Somebody who keeps asking for pages that do not exist gets a refusal without rendering:
 * docs/security.md, "Invented addresses".
 */
export async function limitMissingPages(
  request: Request,
  limiter: RateLimit,
  open: () => Promise<Response>,
): Promise<Response> {
  if (ALWAYS_OPEN.has(new URL(request.url).pathname)) return open()

  const key = clientKey(request.headers.get('cf-connecting-ip') ?? '')
  if ((waiting.get(key) ?? 0) > Date.now()) {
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
  if (response.status === 404 && !(await limiter.limit({ key })).success) pause(key, Date.now())
  return response
}
