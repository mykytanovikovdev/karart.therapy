import type { APIRequestContext, Page } from '@playwright/test'

import { admin, jpeg, png } from '../fixtures'

import { accessHeaders } from './access'
import { expect, test } from './visitor'

const avif = { accept: 'image/avif,image/webp,*/*' }

async function editor(request: APIRequestContext, baseURL: string | undefined) {
  const headers = { ...(await accessHeaders(request, admin.email)), origin: String(baseURL) }
  return {
    upload: async (name: string, mimeType: string, buffer: Buffer): Promise<number> => {
      const response = await request.post('/api/media', {
        headers,
        multipart: { file: { name, mimeType, buffer }, _payload: '{"alt":"Кисти на столе"}' },
      })
      expect(response.status()).toBe(201)
      return ((await response.json()) as { doc: { id: number } }).doc.id
    },
    remove: async (id: number) => {
      expect((await request.delete(`/api/media/${id}`, { headers })).ok()).toBe(true)
    },
  }
}

const widthOf = (page: Page, src: string) =>
  page.evaluate(async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return image.naturalWidth
  }, src)

test('a photo is served small and in the format that the browser reads', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const name = `Большое фото ${testInfo.project.name}.png`
  const { upload, remove } = await editor(request, baseURL)
  await page.goto('/')
  const id = await upload(name, 'image/png', await page.screenshot())
  const url = `/img/${encodeURIComponent(name)}`

  expect(await widthOf(page, `${url}?w=320`)).toBe(320)
  for (const [headers, type] of [
    [avif, 'image/avif'],
    [{ accept: 'image/webp' }, 'image/webp'],
    [{ accept: '*/*' }, 'image/jpeg'],
  ] as const) {
    const response = await request.get(`${url}?w=640`, { headers })
    expect(response.status()).toBe(200)
    expect(response.headers()).toMatchObject({ 'content-type': type, vary: /accept/i })
  }
  await remove(id)
})

test('a deleted photo is gone, and its name shows the next one', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const name = `again-${testInfo.project.name}.jpg`
  const url = `/img/${name}?w=320`
  const { upload, remove } = await editor(request, baseURL)
  await page.goto('/')

  const first = await upload(name, 'image/jpeg', await page.screenshot({ type: 'jpeg' }))
  const before = await (await request.get(url, { headers: avif })).body()
  await remove(first)
  expect((await request.get(url, { headers: avif })).status()).toBe(404)

  const second = await upload(name, 'image/jpeg', jpeg)
  const after = await request.get(url, { headers: avif })
  expect(after.status()).toBe(200)
  expect((await after.body()).equals(before)).toBe(false)
  await remove(second)
})

test('a photo that cannot be made smaller is shown as it is', async ({
  request,
  baseURL,
}, testInfo) => {
  const name = `broken-${testInfo.project.name}.png`
  const broken = Buffer.from(png)
  broken.fill(0, broken.indexOf('IDAT') + 4, broken.indexOf('IEND') - 8)
  const { upload, remove } = await editor(request, baseURL)
  const id = await upload(name, 'image/png', broken)

  const response = await request.get(`/img/${name}?w=320`, { maxRedirects: 0 })
  expect(response.status()).toBe(307)
  expect(response.headers()).toMatchObject({
    location: `/api/media/file/${name}`,
    'cache-control': 'no-store',
  })
  await remove(id)
})

test('nothing but photos in the listed sizes can be asked for', async ({ request }) => {
  for (const query of ['', '?w=', '?w=641', '?w=0640', '?w=640.0', '?w=99999', '?w=-1', '?w=NaN']) {
    expect((await request.get(`/img/sample.png${query}`)).status()).toBe(400)
  }
  for (const name of [
    'missing.png',
    'documents%2Fsample.pdf',
    'documents%252Fsample.pdf',
    '..%2Fdocuments%2Fsample.pdf',
    '%00',
  ]) {
    expect((await request.get(`/img/${name}?w=640`)).status()).toBe(404)
  }
  expect((await request.get('/img/%E0%A4%A?w=640')).status()).toBe(400)
})
