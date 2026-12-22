import { createHash } from 'node:crypto'

import { isCurrent, parseJwt } from './jwt'

const COOKIE = 'payload-token'

function readToken(headers: Headers): string | undefined {
  const [scheme, token] = headers.get('authorization')?.split(' ') ?? []
  if (scheme === 'JWT' || scheme === 'Bearer') return token

  for (const pair of headers.get('cookie')?.split(';') ?? []) {
    const separator = pair.indexOf('=')
    if (pair.slice(0, separator).trim() === COOKIE) return pair.slice(separator + 1).trim()
  }
  return undefined
}

/**
 * Whether the request carries a session token that this site signed and that has not expired.
 *
 * It only decides how much work the Worker is ready to do for a request. Whether the account still
 * exists and what it may do is checked later by Payload.
 */
export async function hasSession(headers: Headers, payloadSecret: string): Promise<boolean> {
  const token = parseJwt(readToken(headers))
  if (!payloadSecret || !token) return false

  // Payload signs with HS256 and a key derived from its secret in exactly this way.
  const secret = createHash('sha256').update(payloadSecret).digest('hex').slice(0, 32)
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  // The algorithm is fixed here, so a token that asks for another one does not pass.
  return (
    (await crypto.subtle.verify('HMAC', key, token.signature, token.signed)) &&
    isCurrent(token.claims)
  )
}
