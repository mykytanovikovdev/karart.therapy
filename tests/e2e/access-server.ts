// Stands in for https://<team>.cloudflareaccess.com. Playwright starts it next to the Worker.
import { createServer } from 'node:http'

import { createIssuer } from '../access-token.ts'

import { access } from './access.ts'

const issuer = await createIssuer()

async function respond(url: URL): Promise<string | undefined> {
  if (url.pathname === '/cdn-cgi/access/certs') return JSON.stringify(issuer.certs)
  if (url.pathname !== '/token') return undefined

  const { email, audience = '' } = Object.fromEntries(url.searchParams)
  return issuer.sign({ issuer: access.issuer, audience, email, expiresIn: 3600 })
}

createServer((request, response) => {
  void respond(new URL(request.url ?? '/', access.issuer)).then((body) => {
    response.writeHead(body === undefined ? 404 : 200).end(body)
  })
}).listen(Number(new URL(access.issuer).port))
