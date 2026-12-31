import { SEND_REQUEST_PATH } from '../lib/paths'

import { MAX_ANONYMOUS_BODY, MAX_EDITOR_BODY } from './limits'

const READING_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** The technical address, with or without the final dot that DNS allows. */
const TECHNICAL_HOST = /\.workers\.dev\.?$/
/** Only the schedule of worker.ts calls it, and goes around the guard. It renews every page of the site. */
const INTERNAL_PATH = '/api/renew-site'
const PUBLIC_FILE = /^\/api\/(media|documents)\/file\/[^/]+$/

function reject(status: number, message: string): Response {
  // The same shape as Payload's own errors, so the admin panel shows them properly.
  return Response.json(
    { errors: [{ message }] },
    { status, headers: { 'cache-control': 'no-store' } },
  )
}

function normalizePath(pathname: string): string | undefined {
  try {
    const path = decodeURIComponent(pathname).replace(/\/{2,}/g, '/')
    return path.length > 1 ? path.replace(/\/$/, '') : path
  } catch {
    return undefined
  }
}

const isInside = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

function isPublic(method: string, hostname: string, path: string): boolean {
  if (TECHNICAL_HOST.test(hostname) || isInside(path, '/admin')) return false
  if (!READING_METHODS.has(method)) return method === 'POST' && path === SEND_REQUEST_PATH
  return !isInside(path, '/api') || PUBLIC_FILE.test(path)
}

/**
 * Returns a rejection, or nothing when the request may go on. Must not read the body: that is the
 * point of the guard, see docs/security.md.
 */
export async function guard(
  request: Request,
  isSignedIn: () => Promise<boolean>,
): Promise<Response | undefined> {
  const { method } = request
  const isChange = CHANGING_METHODS.has(method)
  if (!isChange && !READING_METHODS.has(method)) return reject(405, 'Method not allowed.')

  // With the cookie of the preview as its value, this header renders and stores a page anew on every request.
  if (request.headers.has('x-prerender-revalidate')) return reject(400, 'Bad request.')

  const url = new URL(request.url)
  const path = normalizePath(url.pathname)
  if (path === undefined) return reject(400, 'Bad request.')

  // For everybody: Access may let in a person who has no account.
  if (isInside(path, INTERNAL_PATH)) return reject(404, 'Not found.')

  const signedIn = await isSignedIn()
  if (!signedIn && !isPublic(method, url.hostname, path)) {
    return reject(403, 'You are not allowed to perform this action.')
  }

  // Static files never get here. The rest of /_next is rewritten by OpenNext after the guard:
  // /_next/data/<build>/api/users.json becomes /api/users.
  if (isInside(path, '/_next')) return reject(404, 'Not found.')

  // Browsers name the site that sends a change, and other sites cannot fake it.
  if (isChange && request.headers.get('origin') !== url.origin) {
    return reject(403, 'Changes are accepted only from the pages of this site.')
  }

  if (request.body !== null) {
    // Browsers always send the length. Without it the size is unknown until the body is read.
    const length = Number(request.headers.get('content-length') ?? Number.NaN)
    if (!Number.isInteger(length) || length < 0) return reject(411, 'Content-Length is required.')
    if (length > (signedIn ? MAX_EDITOR_BODY : MAX_ANONYMOUS_BODY)) {
      return reject(413, 'The request is too large.')
    }
  }

  return undefined
}
