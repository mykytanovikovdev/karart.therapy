import { rmSync } from 'node:fs'
import path from 'node:path'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlatformProxy } from 'wrangler'

import { ui } from '@/content/ui.ru'
import { backUp } from '@/lib/backup'
import { openBackupStorage } from '@/lib/backup-storage'
import { getCloudflare } from '@/lib/cloudflare'
import { copyDatabase, type DatabaseCopy } from '@/lib/database-copy'
import { restoreBackup } from '@/lib/restore-backup'
import { sendMessage } from '@/lib/telegram'

import { createFakeStorage, key } from '../backup-storage'

import { environment } from './environment'

vi.mock('@/lib/telegram', () => ({ sendMessage: vi.fn() }))

const ORIGIN = 'https://storage.test'
const authorizeUrl = `${ORIGIN}/b2api/v4/b2_authorize_account`
const EMPTY_STATE = path.join(environment.LOCAL_STATE_DIR, 'restored')
const LONG_TEXT = `It's "long" 🙂\n${'я'.repeat(80_000)}`

const request = {
  status: 'new' as const,
  name: 'Мария Выдуманная',
  purpose: 'Знакомство',
  contactMethod: 'telegram' as const,
  contact: '@example_name',
  preferredTime: 'По будням',
  message: 'Private words',
  consent: true,
}

type Site = Pick<CloudflareEnv, 'D1' | 'R2'>

let payload: Payload
let site: Site
let storage: ReturnType<typeof createFakeStorage>

const open = () => openBackupStorage({ ...key, authorizeUrl })

const lastDatabase = () => {
  const file = storage.versions.find(({ fileName }) => fileName.startsWith('database/'))
  return JSON.parse(new TextDecoder().decode(file?.body)) as DatabaseCopy
}

const putFile = (name: string, content: string) =>
  site.R2.put(name, content, { httpMetadata: { contentType: 'image/webp' } })

async function emptyBucket(bucket: R2Bucket) {
  const { objects } = await bucket.list()
  await bucket.delete(objects.map(({ key: name }) => name))
}

/** A new database and a new bucket, as after the loss of everything. */
async function withEmptySite(check: (empty: Site) => Promise<void>) {
  rmSync(EMPTY_STATE, { recursive: true, force: true })
  const { env, dispose } = await getPlatformProxy<Site>({
    persist: { path: EMPTY_STATE },
    remoteBindings: false,
  })
  try {
    await check(env)
  } finally {
    await dispose()
    rmSync(EMPTY_STATE, { recursive: true, force: true })
  }
}

beforeAll(async () => {
  payload = await getPayload({ config })
  site = (await getCloudflare()).env

  await payload.create({ collection: 'requests', data: request })
  await payload.create({
    collection: 'events',
    data: {
      _status: 'published',
      title: 'Группа',
      startsAt: '2099-01-16T14:00:00.000Z',
      startsAt_tz: 'Asia/Tbilisi',
      endsAt: '2099-01-16T17:00:00.000Z',
      endsAt_tz: 'Asia/Tbilisi',
      price: 80,
      text: 'Выдуманная встреча.',
    },
  })
  // Longer than D1 allows a whole statement to be
  await site.D1.prepare('UPDATE events SET text = ?').bind(LONG_TEXT).run()
  // The table of questions was created before the table of pages that it refers to
  await site.D1.batch([
    site.D1.prepare(`INSERT OR IGNORE INTO prices (id, _status) VALUES (1, 'draft')`),
    site.D1.prepare(
      `INSERT INTO prices_faq_items (_order, _parent_id, id) VALUES (1, 1, 'question')`,
    ),
  ])
  const realFetch = globalThis.fetch
  vi.stubGlobal('fetch', (...input: Parameters<typeof fetch>) => {
    const call = new Request(...input)
    return call.url.startsWith(ORIGIN) ? storage.handle(call) : realFetch(...input)
  })
})

beforeEach(async () => {
  storage = createFakeStorage(ORIGIN)
  vi.mocked(sendMessage).mockReset().mockResolvedValue(true)
  vi.stubEnv('BACKUP_KEY_ID', key.id)
  vi.stubEnv('BACKUP_KEY', key.secret)
  vi.stubEnv('BACKUP_AUTHORIZE_URL', authorizeUrl)
  await emptyBucket(site.R2)
  for (const name of ['рисунок 1.webp', 'clay.webp', 'paint.webp']) await putFile(name, name)
})

afterAll(async () => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  await emptyBucket(site.R2)
  await site.D1.prepare('DELETE FROM prices').run()
  await payload.delete({ collection: 'requests', where: {} })
  await payload.delete({ collection: 'events', where: {} })
  await payload.destroy()
})

describe('the copy of the site', () => {
  it('holds nothing of a request', async () => {
    await backUp(site)
    const { tables } = lastDatabase()
    expect(tables.find(({ name }) => name === 'requests')).toMatchObject({ rows: [] })
    const everything = JSON.stringify(tables)
    expect(everything).toContain('Группа')
    for (const value of [request.name, request.contact, request.message]) {
      expect(everything).not.toContain(value)
    }
  })

  it('takes only new and changed files, and keeps the versions of deleted ones', async () => {
    const sent = () =>
      storage.versions
        .splice(0)
        .reverse()
        .filter(({ fileName }) => fileName.startsWith('files/'))
        .map(({ action, fileName }) => `${action} ${fileName}`)

    await backUp(site)
    expect(storage.versions.filter(({ type }) => type === 'image/webp')).toHaveLength(3)
    const before = [...storage.versions]
    await putFile('clay.webp', 'changed')
    await putFile('new.webp', 'new')
    await site.R2.delete('paint.webp')
    await backUp(site)

    storage.versions.splice(-before.length)
    expect(sent()).toEqual([
      'upload files/clay.webp',
      'upload files/new.webp',
      'hide files/paint.webp',
    ])
  })

  it('survives a storage that is busy for a moment', async () => {
    storage.failures.push(503, 503)
    await backUp(site)
    expect(storage.versions).toHaveLength(4)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('is reported when it fails, and has no database without its files', async () => {
    storage.failures.push(503, 503, 503)
    await expect(backUp(site)).rejects.toThrow('b2_upload_file: 503 service_unavailable')
    expect(storage.versions).toHaveLength(0)
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ text: ui.notifications.backup.failed })
  })

  it('reports a wrong key without showing it', async () => {
    vi.stubEnv('BACKUP_KEY', 'wrong-secret')
    const error: unknown = await backUp(site).catch((reason: unknown) => reason)
    expect(String(error)).toContain('401 unauthorized')
    expect(String(error)).not.toContain('wrong-secret')
    expect(sendMessage).toHaveBeenCalledOnce()
  })

  it('says once a month that all is well', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-31T01:30:00Z') })
    try {
      await backUp(site)
      expect(sendMessage).not.toHaveBeenCalled()
      vi.setSystemTime(new Date('2027-02-01T01:30:00Z'))
      await backUp(site)
    } finally {
      vi.useRealTimers()
    }
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ text: ui.notifications.backup.kept(3) })
  })

  it('is not made without a key', async () => {
    vi.stubEnv('BACKUP_KEY', '')
    await backUp(site)
    expect(storage.versions).toHaveLength(0)
  })
})

describe('the restored site', () => {
  it('is the same as the copied one', async () => {
    await backUp(site)
    await withEmptySite(async (empty) => {
      const { files } = await restoreBackup(await open(), empty)
      expect(files).toBe(3)

      const [before, after] = [await copyDatabase(site.D1), await copyDatabase(empty.D1)]
      expect(after.tables).toEqual(before.tables)
      expect(after.indexes).toEqual(before.indexes)
      expect((await empty.D1.prepare('PRAGMA foreign_key_check').all()).results).toEqual([])
      expect(await empty.D1.prepare('SELECT text FROM events').first('text')).toBe(LONG_TEXT)

      const file = await empty.R2.get('рисунок 1.webp')
      expect(await file?.text()).toBe('рисунок 1.webp')
      expect(file?.httpMetadata?.contentType).toBe('image/webp')

      await expect(restoreBackup(await open(), empty)).rejects.toThrow('not empty')
    })
  })

  it('has the files of the chosen day, also those deleted later', async () => {
    await backUp(site)
    const day = lastDatabase().createdAt.slice(0, 10)
    await site.R2.delete('clay.webp')
    await putFile('paint.webp', 'changed')
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2099-01-01T01:30:00Z') })
    try {
      await backUp(site)
    } finally {
      vi.useRealTimers()
    }

    await withEmptySite(async (empty) => {
      await restoreBackup(await open(), empty, day)
      expect(await (await empty.R2.get('clay.webp'))?.text()).toBe('clay.webp')
      expect(await (await empty.R2.get('paint.webp'))?.text()).toBe('paint.webp')
    })
    await expect(restoreBackup(await open(), site, '2001-01-01')).rejects.toThrow('no copy')
  })
})
