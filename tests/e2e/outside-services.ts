// Stands in for Cloudflare Access, Turnstile and Telegram. Playwright starts it next to the Worker.
import { createServer, type IncomingMessage } from 'node:http'
import { text } from 'node:stream/consumers'

import { createIssuer } from '../access-token.ts'

import { access } from './access.ts'
import { telegram } from './telegram.ts'
import { turnstile } from './turnstile.ts'

const issuer = await createIssuer()
const messages: unknown[] = []

/** The token of a test is the very answer that it wants to get. */
async function verify(request: IncomingMessage): Promise<string> {
  const form = new URLSearchParams(await text(request))
  return form.get('secret') === turnstile.secret ? (form.get('response') ?? '') : '{}'
}

async function respond(request: IncomingMessage): Promise<string | undefined> {
  const url = new URL(request.url ?? '/', access.issuer)
  if (url.href === turnstile.verifyUrl) return verify(request)
  if (url.href === `${telegram.apiUrl}/messages`) return JSON.stringify(messages)
  if (url.href === `${telegram.apiUrl}/bot${telegram.token}/sendMessage`) {
    messages.push(JSON.parse(await text(request)))
    return '{"ok":true}'
  }
  if (url.pathname === '/cdn-cgi/access/certs') return JSON.stringify(issuer.certs)
  if (url.pathname !== '/token') return undefined

  const { email, audience = '' } = Object.fromEntries(url.searchParams)
  return issuer.sign({ issuer: access.issuer, audience, email, expiresIn: 3600 })
}

createServer((request, response) => {
  void respond(request).then((body) => {
    response.writeHead(body === undefined ? 404 : 200).end(body)
  })
}).listen(Number(new URL(access.issuer).port))
