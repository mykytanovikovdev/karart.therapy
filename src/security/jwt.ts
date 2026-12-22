export interface Jwt {
  header: { alg?: unknown; kid?: unknown }
  claims: Record<string, unknown>
  /** What the signature covers. */
  signed: Uint8Array<ArrayBuffer>
  signature: Uint8Array<ArrayBuffer>
}

function decode(part: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
}

/** Object() turns null, which is valid JSON, into an object without fields. */
const parse = (part: string) =>
  Object(JSON.parse(new TextDecoder().decode(decode(part)))) as Record<string, unknown>

/** Splits a token into its parts. It checks nothing: the caller verifies the signature. */
export function parseJwt(token: string | null | undefined): Jwt | undefined {
  const [header, claims, signature, ...rest] = token?.split('.') ?? []
  if (!header || !claims || !signature || rest.length > 0) return undefined

  try {
    return {
      header: parse(header),
      claims: parse(claims),
      signed: new TextEncoder().encode(`${header}.${claims}`),
      signature: decode(signature),
    }
  } catch {
    return undefined
  }
}

export function isCurrent({ exp }: Jwt['claims']): boolean {
  return typeof exp === 'number' && exp * 1000 > Date.now()
}
