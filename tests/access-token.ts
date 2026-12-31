/** Plays Cloudflare Access: signs tokens and publishes the keys to check them with. */
const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

export interface TokenOptions {
  issuer: string
  audience: string
  email?: string
  country?: string
  signedInAt?: Date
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
    async sign({ issuer, audience, email, expiresIn = 60, alg = 'RS256', ...rest }: TokenOptions) {
      const seconds = (date: Date) => Math.floor(date.getTime() / 1000)
      const { country, signedInAt = new Date() } = rest
      const [iat, exp] = [seconds(signedInAt), seconds(new Date()) + expiresIn]
      const signed = [
        encode({ alg, kid: rest.kid ?? kid }),
        encode({ iss: issuer, aud: [audience], iat, exp, email, country }),
      ].join('.')
      const signature = await crypto.subtle.sign(ALGORITHM, privateKey, Buffer.from(signed))
      return `${signed}.${Buffer.from(signature).toString('base64url')}`
    },
  }
}
