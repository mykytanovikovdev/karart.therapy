import { clientKey } from './client-key'

/** Tells one visitor from another without keeping the address: it cannot be found without the secret. */
export async function senderOf(ip: string): Promise<string> {
  const bytes = (text: string) => new TextEncoder().encode(text)
  const algorithm = { name: 'HMAC', hash: 'SHA-256' }
  const secret = bytes(process.env.PAYLOAD_SECRET)
  const key = await crypto.subtle.importKey('raw', secret, algorithm, false, ['sign'])
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    bytes(`sender of a request: ${clientKey(ip)}`),
  )
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}
