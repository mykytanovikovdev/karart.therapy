// Stands in for Cloudflare Access, Turnstile, Telegram and the storage of copies. Playwright starts it next to the Worker.
import { createServer, type IncomingMessage } from 'node:http'
import { buffer, text } from 'node:stream/consumers'

import { createIssuer } from '../access-token.ts'
import { createFakeStorage } from '../backup-storage.ts'

import { access } from './access.ts'
import { backup } from './backup.ts'
import { telegram } from './telegram.ts'
import { turnstile } from './turnstile.ts'

const issuer = await createIssuer()
const messages: unknown[] = []
const storage = createFakeStorage(backup.origin)

/** The token of a test is the very answer that it wants to get. */
async function verify(request: IncomingMessage): Promise<string> {
  const form = new URLSearchParams(await text(request))
  return form.get('secret') === turnstile.secret ? (form.get('response') ?? '') : '{}'
}

async function keepCopy(url: URL, request: IncomingMessage): Promise<string> {
  const { method, headers } = request
  const body = method === 'POST' ? new Uint8Array(await buffer(request)) : undefined
  const call = new Request(url, { method, headers: headers as Record<string, string>, body })
  return (await storage.handle(call)).text()
}

async function respond(request: IncomingMessage): Promise<string | undefined> {
  const url = new URL(request.url ?? '/', access.issuer)
  if (url.href === backup.filesUrl) {
    return JSON.stringify(storage.versions.map(({ fileName }) => fileName))
  }
  if (url.pathname.startsWith('/b2api/')) return keepCopy(url, request)
  if (url.href === turnstile.verifyUrl) return verify(request)
  if (url.href === `${telegram.apiUrl}/messages`) return JSON.stringify(messages)
  if (url.href === `${telegram.apiUrl}/bot${telegram.token}/sendMessage`) {
    messages.push(JSON.parse(await text(request)))
    return '{"ok":true}'
  }
  if (url.pathname === '/cdn-cgi/access/certs') return JSON.stringify(issuer.certs)
  if (url.pathname !== '/token') return undefined

  const { email, audience = '' } = Object.fromEntries(url.searchParams)
  return issuer.sign({
    issuer: access.issuer,
    audience,
    email,
    country: 'GE',
    expiresIn: 3600,
  })
}

createServer((request, response) => {
  void respond(request).then((body) => {
    response.writeHead(body === undefined ? 404 : 200).end(body)
  })
}).listen(Number(new URL(access.issuer).port))
