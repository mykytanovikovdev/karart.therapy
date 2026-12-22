import { createHash } from 'node:crypto'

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

function decode(part: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
}

/**
 * Whether the request carries a session token that this site signed and that has not expired.
 *
 * It only decides how much work the Worker is ready to do for a request. Whether the account still
 * exists and what it may do is checked later by Payload.
 */
export async function hasSession(headers: Headers, payloadSecret: string): Promise<boolean> {
  const [header, body, signature, ...rest] = readToken(headers)?.split('.') ?? []
  if (!payloadSecret || !header || !body || !signature || rest.length > 0) return false

  try {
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
    const signed = new TextEncoder().encode(`${header}.${body}`)
    if (!(await crypto.subtle.verify('HMAC', key, decode(signature), signed))) return false

    const { exp } = JSON.parse(new TextDecoder().decode(decode(body))) as { exp?: unknown }
    return typeof exp === 'number' && exp * 1000 > Date.now()
  } catch {
    return false
  }
}
