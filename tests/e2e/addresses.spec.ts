import { request as httpRequest, type IncomingMessage } from 'node:http'

import { admin } from '../fixtures'

import { accessHeaders } from './access'
import { listedPages } from './pages'
import { expect, test } from './visitor'

/** Playwright cannot override the Host header, so this goes through node:http. */
function open(
  baseURL: string | undefined,
  headers: Record<string, string>,
): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(baseURL ?? '', { headers }, (response) => {
      response.resume()
      resolve(response)
    })
    req.on('error', reject)
    req.end()
  })
}

test('search engines get the list of pages and stay out of the admin panel', async ({
  request,
}) => {
  const rules = await (await request.get('/robots.txt')).text()
  expect(rules).toContain('Disallow: /admin\n')
  expect(rules).toMatch(/^Sitemap: http.+\/sitemap\.xml$/m)

  const pages = await listedPages(request)
  expect(pages).toEqual(expect.arrayContaining(['/', '/about', '/methods/clay', '/contacts']))
  expect(pages.filter((path) => /^\/(booking\/|admin|api)/.test(path))).toEqual([])
})

test('only the admin panel asks for the theme, which makes Chrome load a page twice', async ({
  request,
}) => {
  for (const path of ['/', '/prices', '/nothing-here']) {
    expect((await request.get(path)).headers()).not.toHaveProperty('critical-ch')
  }
  const headers = await accessHeaders(request, admin.email)
  expect((await request.get('/admin', { headers })).headers()).toHaveProperty('critical-ch')
})

test('workers.dev opens only through Cloudflare Access and is not indexed', async ({
  baseURL,
  request,
}) => {
  const host = 'site.account.workers.dev'
  expect((await open(baseURL, { host })).statusCode).toBe(403)

  const allowed = await open(baseURL, { host, ...(await accessHeaders(request, admin.email)) })
  expect(allowed.statusCode).toBe(200)
  expect(allowed.headers['x-robots-tag']).toBe('noindex, nofollow')
})

test('www leads to the main address before anything else is checked', async ({ baseURL }) => {
  const response = await open(`${baseURL}/admin?a=b`, {
    host: `www.${new URL(String(baseURL)).host}`,
  })
  expect(response.statusCode).toBe(301)
  expect(response.headers.location).toBe(`${baseURL}/admin?a=b`)
})

test('other addresses can be indexed', async ({ baseURL }) => {
  for (const host of ['example.com', 'site.workers.dev.example.com']) {
    const response = await open(baseURL, { host })
    expect(response.statusCode).toBe(200)
    expect(response.headers['x-robots-tag']).toBeUndefined()
  }
})
