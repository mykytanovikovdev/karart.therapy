/** Plays Cloudflare Access in tests: signs tokens and publishes the keys to check them with. */
const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

export interface TokenOptions {
  issuer: string
  audience: string
  expiresIn?: number
  alg?: string
  kid?: string
}

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

export async function createIssuer(kid = 'key-1') {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { ...ALGORITHM, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['sign', 'verify'],
  )
  const jwk = await crypto.subtle.exportKey('jwk', publicKey)

  return {
    certs: { keys: [{ ...jwk, kid }] },
    async sign({ issuer, audience, expiresIn = 60, alg = 'RS256', ...rest }: TokenOptions) {
      const exp = Math.floor(Date.now() / 1000) + expiresIn
      const signed = [
        encode({ alg, kid: rest.kid ?? kid }),
        encode({ iss: issuer, aud: [audience], exp, email: 'editor@example.com' }),
      ].join('.')
      const signature = await crypto.subtle.sign(ALGORITHM, privateKey, Buffer.from(signed))
      return `${signed}.${Buffer.from(signature).toString('base64url')}`
    },
  }
}
