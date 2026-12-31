import { isCurrent, parseJwt } from './jwt'

const HEADER = 'cf-access-jwt-assertion'
const COOKIE = /(?:^|;\s*)CF_Authorization=([^;]+)/

/**
 * Access adds its header only where it stands. On an open page the same token is in its cookie. Not for the admin panel and
 * the API: there a request without the header has come around Access.
 */
export function withAccessCookie(headers: Headers): Headers {
  const complete = new Headers(headers)
  const [, token] = COOKIE.exec(headers.get('cookie') ?? '') ?? []
  if (token && !headers.has(HEADER)) complete.set(HEADER, token)
  return complete
}

/** The person whom Cloudflare Access let in, see docs/security.md. */
export interface AccessIdentity {
  email: string
  signedInAt: Date
  country: unknown
}

interface CachedKeys {
  keys: Map<string, CryptoKey>
  loadedAt: number
  /** Until then an unknown key is not asked for. */
  pausedUntil: number
}

const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const KEYS_LIFETIME = 60 * 60 * 1000
/** Invented key names must not turn into a flood of requests to Cloudflare. */
const RELOAD_PAUSE = 60 * 1000
const RELOAD_TIMEOUT = 5 * 1000
/** Short: while the keys are missing, nobody can sign in. */
const PAUSE_AFTER_FAILURE = 5 * 1000

const cache = new Map<string, CachedKeys>()
const NOTHING: CachedKeys = { keys: new Map(), loadedAt: 0, pausedUntil: 0 }

async function loadKeys(teamDomain: string): Promise<Map<string, CryptoKey>> {
  const response = await fetch(`${teamDomain}/cdn-cgi/access/certs`, {
    signal: AbortSignal.timeout(RELOAD_TIMEOUT),
  })
  if (!response.ok) throw new Error(`Access keys: HTTP ${response.status}`)

  const { keys } = await response.json<{ keys: (JsonWebKey & { kid: string })[] }>()
  return new Map(
    await Promise.all(
      keys.map(
        async (key) =>
          [
            key.kid,
            await crypto.subtle.importKey('jwk', key, ALGORITHM, false, ['verify']),
          ] as const,
      ),
    ),
  )
}

async function findKey(teamDomain: string, kid: string): Promise<CryptoKey | undefined> {
  const now = Date.now()
  const { keys: cached, loadedAt, pausedUntil } = cache.get(teamDomain) ?? NOTHING
  const known = cached.get(kid)
  if ((known && now - loadedAt < KEYS_LIFETIME) || now < pausedUntil) return known

  try {
    const keys = await loadKeys(teamDomain)
    cache.set(teamDomain, { keys, loadedAt: now, pausedUntil: now + RELOAD_PAUSE })
    return keys.get(kid)
  } catch (error) {
    console.error('Cannot load the keys of Cloudflare Access', error)
    const nextTry = Date.now() + PAUSE_AFTER_FAILURE
    cache.set(teamDomain, { keys: cached, loadedAt, pausedUntil: nextTry })
    return known
  }
}

export async function getAccessIdentity(headers: Headers): Promise<AccessIdentity | undefined> {
  const { ZERO_TRUST_TEAM_DOMAIN: teamDomain, ZERO_TRUST_AUD: audience } = process.env
  const token = parseJwt(headers.get(HEADER))
  if (!teamDomain || !audience || !token) return undefined

  const { header, claims, signed, signature } = token
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return undefined
  if (claims.iss !== teamDomain || !isCurrent(claims)) return undefined
  if (!Array.isArray(claims.aud) || !claims.aud.includes(audience)) return undefined

  const key = await findKey(teamDomain, header.kid)
  if (!key || !(await crypto.subtle.verify(ALGORITHM, key, signature, signed))) return undefined

  const { email, iat, country } = claims
  if (typeof email !== 'string' || typeof iat !== 'number') return undefined
  return { email: email.toLowerCase(), signedInAt: new Date(iat * 1000), country }
}
