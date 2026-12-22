import { clientKey } from './client-key'
import { MAX_ANONYMOUS_BODY, MAX_EDITOR_BODY } from './limits'
import { hasSession } from './session'

export interface GuardContext {
  payloadSecret: string
  /** Whether Cloudflare Access let the visitor in, see access.ts. */
  passedAccess: () => Promise<boolean>
  /** Sign-in and password reset attempts. Resolves to false when the limit is reached. */
  allowAuthAttempt: (key: string) => Promise<boolean>
  /** Everything that runs application code for the admin panel. */
  allowAdminRequest: (key: string) => Promise<boolean>
}

const METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'])

/** Sign-in endpoints: the only API calls that make sense without a session. */
const AUTH_ATTEMPTS = new Set([
  'POST /api/users/login',
  'POST /api/users/forgot-password',
  'POST /api/users/reset-password',
])
const ANONYMOUS_API = new Set([
  ...AUTH_ATTEMPTS,
  'POST /api/users/logout',
  'GET /api/users/me',
  'GET /api/users/init',
])
/** The technical address, with or without the final dot that DNS allows. */
const TECHNICAL_HOST = /\.workers\.dev\.?$/
const PUBLIC_FILE = /^\/api\/media\/file\/[^/]+$/

function reject(status: number, message: string, headers: HeadersInit = {}): Response {
  // The same shape as Payload's own errors, so the admin panel shows them properly.
  return Response.json(
    { errors: [{ message }] },
    { status, headers: { 'cache-control': 'no-store', ...headers } },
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

/**
 * Turns away requests that must not reach the application. Returns nothing when a request is fine.
 *
 * Payload checks access after it has read the whole request body into memory, and a Worker has
 * 128 MB. So size, session and frequency are checked here, before any of the body is read.
 */
export async function guard(
  request: Request,
  context: GuardContext,
): Promise<Response | undefined> {
  const { method, headers } = request
  if (!METHODS.has(method)) return reject(405, 'Method not allowed.')

  const url = new URL(request.url)
  // The technical address is for the owners only, the public site gets its own domain.
  if (TECHNICAL_HOST.test(url.hostname) && !(await context.passedAccess())) {
    return reject(403, 'You are not allowed to perform this action.')
  }

  const path = normalizePath(url.pathname)
  if (path === undefined) return reject(400, 'Bad request.')

  // Payload lets anyone create the first account while there are none. Accounts are created with
  // `pnpm user:create` instead.
  if (path === '/api/users/first-register') return reject(404, 'Not found.')

  const signedIn = await hasSession(headers, context.payloadSecret)
  const route = `${method === 'HEAD' ? 'GET' : method} ${path}`
  const isApi = isInside(path, '/api')
  const isPublicFile = route.startsWith('GET ') && PUBLIC_FILE.test(path)

  if (isApi && !signedIn && !ANONYMOUS_API.has(route) && !isPublicFile) {
    return reject(403, 'You are not allowed to perform this action.')
  }

  if (request.body !== null) {
    // Browsers always send the length. Without it the size is unknown until the body is read.
    const length = Number(headers.get('content-length') ?? Number.NaN)
    if (!Number.isInteger(length) || length < 0) return reject(411, 'Content-Length is required.')
    if (length > (signedIn ? MAX_EDITOR_BODY : MAX_ANONYMOUS_BODY)) {
      return reject(413, 'The request is too large.')
    }
  }

  const client = clientKey(headers.get('cf-connecting-ip') ?? 'unknown')
  if (AUTH_ATTEMPTS.has(route) && !(await context.allowAuthAttempt(client))) {
    return reject(429, 'Too many attempts. Try again in a minute.', { 'retry-after': '60' })
  }
  if (
    ((isApi && !isPublicFile) || isInside(path, '/admin')) &&
    !(await context.allowAdminRequest(client))
  ) {
    return reject(429, 'Too many requests. Try again in a minute.', { 'retry-after': '60' })
  }

  return undefined
}
