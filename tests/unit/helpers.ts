import { createHash, createHmac } from 'node:crypto'

export const payloadSecret = 'unit-tests-only'

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** Builds a token the way Payload does; every part can be changed to make a bad one. */
export function makeToken({
  secret = payloadSecret,
  alg = 'HS256',
  expiresIn = 60,
}: { secret?: string; alg?: string; expiresIn?: number } = {}): string {
  const key = createHash('sha256').update(secret).digest('hex').slice(0, 32)
  const exp = Math.floor(Date.now() / 1000) + expiresIn
  const signed = `${encode({ alg, typ: 'JWT' })}.${encode({ id: 1, collection: 'users', exp })}`
  return `${signed}.${createHmac('sha256', key).update(signed).digest('base64url')}`
}
