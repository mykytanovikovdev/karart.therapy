import { isCurrent, parseJwt } from './jwt'

export interface AccessSettings {
  /** https://<team>.cloudflareaccess.com */
  teamDomain: string
  /** Audience tag of the Access application that protects this Worker. */
  audience: string
}

interface CachedKeys {
  keys: Map<string, CryptoKey>
  loadedAt: number
}

const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const KEYS_LIFETIME = 60 * 60 * 1000
/** A token with an unknown key makes the Worker look for new keys, but not more often than this. */
const RELOAD_PAUSE = 60 * 1000

const cache = new Map<string, CachedKeys>()

async function loadKeys(teamDomain: string): Promise<Map<string, CryptoKey>> {
  const response = await fetch(`${teamDomain}/cdn-cgi/access/certs`)
  if (!response.ok) throw new Error(`Access keys: HTTP ${response.status}`)

  const { keys } = (await response.json()) as { keys: (JsonWebKey & { kid: string })[] }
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

  const keys = await loadKeys(teamDomain)
  cache.set(teamDomain, { keys, loadedAt: Date.now() })
  return keys.get(kid)
}

/**
 * Whether Cloudflare Access let this visitor in.
 *
 * Access stands in front of the Worker, so normally only such requests arrive. The check is for the
 * day when Access is switched off or set up wrongly: then nobody gets in instead of everybody.
 * `ctx.access` would be simpler, but it does not reach a Worker that has static assets.
 */
export async function passedAccess(
  headers: Headers,
  { teamDomain, audience }: AccessSettings,
): Promise<boolean> {
  const token = parseJwt(headers.get('cf-access-jwt-assertion'))
  if (!teamDomain || !audience || !token) return false

  const { header, claims, signed, signature } = token
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return false
  if (claims.iss !== teamDomain || !isCurrent(claims)) return false
  if (!Array.isArray(claims.aud) || !claims.aud.includes(audience)) return false

  try {
    const key = await findKey(teamDomain, header.kid)
    return key !== undefined && (await crypto.subtle.verify(ALGORITHM, key, signature, signed))
  } catch (error) {
    console.error('Cannot check the Access token', error)
    return false
  }
}
