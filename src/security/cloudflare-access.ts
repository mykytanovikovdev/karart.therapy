import { isCurrent, parseJwt } from './jwt'

interface CachedKeys {
  keys: Map<string, CryptoKey>
  loadedAt: number
}

const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const KEYS_LIFETIME = 60 * 60 * 1000
/** Invented key names must not turn into a flood of requests to Cloudflare. */
const RELOAD_PAUSE = 60 * 1000
const RELOAD_TIMEOUT = 5 * 1000

const cache = new Map<string, CachedKeys>()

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
  const cached = cache.get(teamDomain)
  const age = Date.now() - (cached?.loadedAt ?? 0)
  const known = cached?.keys.get(kid)
  if (known && age < KEYS_LIFETIME) return known
  if (cached && !known && age < RELOAD_PAUSE) return undefined

  try {
    const keys = await loadKeys(teamDomain)
    cache.set(teamDomain, { keys, loadedAt: Date.now() })
    return keys.get(kid)
  } catch (error) {
    console.error('Cannot load the keys of Cloudflare Access', error)
    return known
  }
}

/** Email of the person whom Cloudflare Access let in, see docs/security.md. */
export async function getAccessEmail(headers: Headers): Promise<string | undefined> {
  const { ZERO_TRUST_TEAM_DOMAIN: teamDomain, ZERO_TRUST_AUD: audience } = process.env
  const token = parseJwt(headers.get('cf-access-jwt-assertion'))
  if (!teamDomain || !audience || !token) return undefined

  const { header, claims, signed, signature } = token
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return undefined
  if (claims.iss !== teamDomain || !isCurrent(claims)) return undefined
  if (!Array.isArray(claims.aud) || !claims.aud.includes(audience)) return undefined

  const key = await findKey(teamDomain, header.kid)
  if (!key || !(await crypto.subtle.verify(ALGORITHM, key, signature, signed))) return undefined
  return typeof claims.email === 'string' ? claims.email.toLowerCase() : undefined
}
