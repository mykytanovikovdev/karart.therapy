import config from '@payload-config'
import { createLocalReq, getPayload, ValidationError, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { pagePaths, type PageSlug } from '@/lib/paths'
import { generateTitle, generateURL } from '@/lib/search/seo'
import type { EventItem, Service, User } from '@/payload-types'

import { pdf, seed } from '../../scripts/seed/content'
import { insertion, paragraph, story } from '../../scripts/seed/story'
import * as accounts from '../fixtures'

const editor = { ...accounts.editor, id: 1, collection: 'users' } as User
const lists = ['services', 'methods', 'events'] as const
const pages = Object.keys(pagePaths) as PageSlug[]

const visitor = { overrideAccess: false } as const
const asEditor = { overrideAccess: false, user: editor } as const
const forbidden = { status: 403 }

let payload: Payload

beforeAll(async () => {
  payload = await getPayload({ config })
  await seed(payload)
})

afterAll(async () => {
  await payload.destroy()
})

describe.each(lists)('%s', (collection) => {
  it('show visitors only what is published', async () => {
    const draft = await payload.create({ ...asEditor, collection, data: {}, draft: true })
    const { id } = draft
    expect(draft._status).toBe('draft')

    for (const isDraft of [false, true]) {
      const { docs } = await payload.find({ ...visitor, collection, draft: isDraft })
      expect(docs.length).toBeGreaterThan(0)
      expect(docs.map((doc) => doc.id)).not.toContain(id)
      await expect(
        payload.findByID({ ...visitor, collection, id, draft: isDraft }),
      ).rejects.toMatchObject({ status: 404 })
    }
    await expect(payload.findVersions({ ...visitor, collection })).rejects.toMatchObject(forbidden)

    const { docs } = await payload.find({ ...asEditor, collection, draft: true })
    expect(docs.map((doc) => doc.id)).toContain(id)
    await payload.delete({ ...asEditor, collection, id })
  })

  it('hide an unpublished change of a published entry', async () => {
    const [published] = (await payload.find({ ...visitor, collection, limit: 1 })).docs
    if (!published) throw new Error('Nothing is published.')
    const { id, title } = published
    const data = { title: 'Not ready yet' }
    await payload.update({ ...asEditor, collection, id, data, draft: true })

    expect((await payload.findByID({ ...visitor, collection, id })).title).toBe(title)
    const titles = async (user: typeof visitor | typeof asEditor) => {
      const { docs } = await payload.find({ ...user, collection, draft: true })
      return docs.map((doc) => doc.title)
    }
    expect(await titles(visitor)).not.toContain('Not ready yet')
    expect(await titles(asEditor)).toContain('Not ready yet')
  })

  it('are changed only by an editor', async () => {
    const { id } = await payload.create({ collection, data: {}, draft: true })

    await expect(
      payload.create({ ...visitor, collection, data: {}, draft: true }),
    ).rejects.toMatchObject(forbidden)
    await expect(
      payload.update({ ...visitor, collection, id, data: {}, draft: true }),
    ).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...visitor, collection, id })).rejects.toMatchObject(forbidden)

    await payload.update({ ...asEditor, collection, id, data: { title: 'Draft' }, draft: true })
    await payload.delete({ ...asEditor, collection, id })
  })
})

describe.each(pages)('the page "%s"', (slug) => {
  it('is complete in the invented data, and its changes stay hidden until published', async () => {
    const { title } = await payload.findGlobal({ ...visitor, slug })
    expect(title).toBeTruthy()

    await payload.updateGlobal({ ...asEditor, slug, data: { title: 'Not ready yet' }, draft: true })
    for (const draft of [false, true]) {
      expect((await payload.findGlobal({ ...visitor, slug, draft })).title).toBe(title)
    }
    expect((await payload.findGlobal({ ...asEditor, slug, draft: true })).title).toBe(
      'Not ready yet',
    )

    await expect(payload.updateGlobal({ ...visitor, slug, data: {} })).rejects.toMatchObject(
      forbidden,
    )
    await expect(payload.findGlobalVersions({ ...visitor, slug })).rejects.toMatchObject(forbidden)
  })

  it('disappears from the site when it is unpublished', async () => {
    await payload.updateGlobal({ ...asEditor, slug, data: { _status: 'draft' } })

    for (const draft of [false, true]) {
      expect(await payload.findGlobal({ ...visitor, slug, draft })).not.toHaveProperty('title')
    }
    await payload.updateGlobal({ slug, data: { _status: 'published' } })
  })
})

describe('settings of the site', () => {
  it('can be read by anyone and changed only by an editor', async () => {
    const settings = { slug: 'site-settings', data: { tagline: 'New' } } as const

    expect((await payload.findGlobal({ ...visitor, slug: settings.slug })).name).toBeTruthy()
    await expect(payload.updateGlobal({ ...visitor, ...settings })).rejects.toMatchObject(forbidden)
    expect((await payload.updateGlobal({ ...asEditor, ...settings })).tagline).toBe('New')
  })
})

describe('suggestions for search engines', () => {
  it('put the name after the title and know the address of every page', async () => {
    const req = await createLocalReq({}, payload)
    const { name } = await payload.findGlobal({ slug: 'site-settings' })

    expect(await generateTitle({ doc: { title: 'Prices' }, req } as never)).toBe(`Prices — ${name}`)
    expect(await generateTitle({ doc: {}, req } as never)).toBe(name)
    expect(generateURL({ doc: {}, globalSlug: 'services-page', req } as never)).toBe(
      'http://localhost:3000/services',
    )
    expect(generateURL({ doc: { slug: 'sand' }, req } as never)).toBe(
      'http://localhost:3000/methods/sand',
    )
  })
})

describe('a photo', () => {
  const upload = async () => {
    const file = {
      data: accounts.jpeg,
      mimetype: 'image/jpeg',
      name: 'photo.jpg',
      size: accounts.jpeg.length,
    }
    return payload.create({ ...asEditor, collection: 'media', data: { alt: 'Кисти' }, file })
  }
  const remove = (id: number) => payload.delete({ ...asEditor, collection: 'media', id })

  it('cannot be deleted while a page shows it, and the message says which one', async () => {
    const { docs } = await payload.find({ collection: 'media', sort: 'id', limit: 1 })
    await expect(remove(Number(docs[0]?.id))).rejects.toMatchObject({
      status: 400,
      isPublic: true,
      message: expect.stringMatching(/«Главная», «Обо мне», «Контакты», «Направления: /) as string,
    })

    const { shareImage } = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    await expect(remove(Number(shareImage))).rejects.toThrow('«Общее для всего сайта»')
  })

  it('counts as used in an unpublished change, too, but not in an old version', async () => {
    const { photoAbove: before } = await payload.findGlobal({ slug: 'home', depth: 0 })
    const { id } = await upload()
    const change = (photoAbove: typeof before) =>
      payload.updateGlobal({ ...asEditor, slug: 'home', data: { photoAbove }, draft: true })

    await change(id)
    await expect(remove(id)).rejects.toThrow('«Главная»')
    await change(before)
    expect((await remove(id)).id).toBe(id)
  })

  it('can be deleted when only an old version of an event has it as the cover', async () => {
    const { id: before } = await upload()
    const { id: cover } = await upload()
    const { id } = await payload.create({
      collection: 'events',
      data: { title: 'Обложка', cover: before },
      draft: true,
    })
    await expect(remove(before)).rejects.toThrow('«Анонсы: Обложка»')
    await payload.update({ collection: 'events', id, data: { cover }, draft: true })
    expect((await remove(before)).id).toBe(before)
    await payload.delete({ collection: 'events', id })
    await remove(cover)
  })

  it.each([
    ['a photo', (id: number) => insertion('photo', { photo: id })],
    ['one of several photos', (id: number) => insertion('gallery', { photos: [id] })],
    [
      'the cover of a video',
      (id: number) => insertion('video', { url: 'https://youtu.be/abcdefghijk', cover: id }),
    ],
  ])('counts as used when it is %s in the story of an event', async (_, insert) => {
    const { id } = await upload()
    const event = await payload.create({
      collection: 'events',
      data: { title: 'Рассказ', story: story(paragraph('Чай'), insert(id)) },
      draft: true,
    })
    await expect(remove(id)).rejects.toThrow('«Анонсы: Рассказ»')
    await payload.delete({ collection: 'events', id: event.id })
    expect((await remove(id)).id).toBe(id)
  })
})

describe('documents', () => {
  const documents = { collection: 'documents', data: { title: 'Consent' } } as const
  const upload = (data: Buffer, mimetype: string) => ({
    ...documents,
    file: { data, mimetype, name: 'consent.pdf', size: data.length },
  })

  it('can be downloaded by anyone and changed only by an editor', async () => {
    const { docs } = await payload.find({ ...visitor, collection: 'documents' })
    const [document] = docs
    if (!document) throw new Error('No documents.')
    const { id } = document

    await expect(payload.create({ ...visitor, ...documents })).rejects.toMatchObject(forbidden)
    await expect(payload.update({ ...visitor, ...documents, id })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...visitor, collection: 'documents', id })).rejects.toMatchObject(
      forbidden,
    )
    expect((await payload.update({ ...asEditor, ...documents, id })).title).toBe('Consent')
  })

  it('are served as PDF, whatever type a browser has sent', async () => {
    const { id, mimeType } = await payload.create({
      ...asEditor,
      ...upload(pdf, 'application/pdfx'),
    })
    expect(mimeType).toBe('application/pdf')
    await payload.delete({ ...asEditor, collection: 'documents', id })
  })

  it('are only PDF, whatever the name says', async () => {
    const page = Buffer.from('<!doctype html><script>alert(1)</script>')

    for (const [data, type] of [
      [page, 'application/pdf'],
      [page, 'text/html'],
      [accounts.png, 'application/pdf'],
    ] as const) {
      await expect(payload.create(upload(data, type))).rejects.toMatchObject({ status: 400 })
    }
  })
})

describe('mistakes that must not be published', () => {
  /** Paths of the fields that stopped the operation, or nothing when it succeeded. */
  const problem = async (operation: Promise<unknown>) => {
    try {
      await operation
      return undefined
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error
      return error.data.errors.map(({ path }) => path)
    }
  }
  const first = async (collection: (typeof lists)[number]) => {
    const { docs } = await payload.find({ collection, limit: 1, depth: 0 })
    if (!docs[0]) throw new Error(`No ${collection}.`)
    return docs[0].id
  }

  it('in the choice of methods for the home page', async () => {
    const draft = await payload.create({
      collection: 'methods',
      data: { title: 'Draft' },
      draft: true,
    })
    const show = (items: number[]) =>
      payload.updateGlobal({ slug: 'home', data: { methods: { title: 'Methods', items } } })
    const published = await payload.find({
      collection: 'methods',
      where: { _status: { equals: 'published' } },
      limit: 4,
    })
    const ids = published.docs.map(({ id }) => id)

    expect(await problem(show(ids.slice(0, 3)))).toBeUndefined()
    expect(await problem(show(ids))).toEqual(['methods.items'])
    expect(await problem(show([draft.id]))).toEqual(['methods.items'])
    await payload.delete({ collection: 'methods', id: draft.id })
  })

  it.each<[Partial<Service>, string[] | undefined]>([
    [{ priceFrom: 20, priceTo: 30 }, undefined],
    [{ priceFrom: 20, priceTo: null }, undefined],
    [{ priceFrom: 20, priceTo: 20 }, ['priceTo']],
    [{ priceFrom: -1, priceTo: null }, ['priceFrom']],
  ])('in the price %o', async (data, expected) => {
    const id = await first('services')
    expect(await problem(payload.update({ collection: 'services', id, data }))).toEqual(expected)
  })

  it.each<[Partial<EventItem>, string[] | undefined]>([
    [{ startsAt: '2027-01-10T08:00:00Z', endsAt: '2027-01-10T11:00:00Z' }, undefined],
    [{ startsAt: '2027-01-10T08:00:00Z', endsAt: '2027-01-10T08:00:00Z' }, ['endsAt']],
  ])('in the time of an event %o', async (data, expected) => {
    const id = await first('events')
    expect(await problem(payload.update({ collection: 'events', id, data }))).toEqual(expected)
  })

  it.each([
    ['nothing wrong', insertion('divider'), undefined],
    ['an empty photo', insertion('photo'), '«Фото»'],
    [
      'a link to another site',
      insertion('video', { url: 'https://evil.com/abcdefghijk', cover: 1 }),
      '«Ссылка на видео»',
    ],
    ['an empty question', insertion('question'), '«Вопрос», «Ответ»'],
  ])('in the story of an event: %s', async (_, inserted, field) => {
    const id = await first('events')
    const data = { story: story(paragraph('Чай'), inserted) }
    const error = await payload.update({ collection: 'events', id, data }).then(
      () => undefined,
      (reason: unknown) => (reason as ValidationError).data.errors[0]?.message,
    )
    expect(error).toBe(field && `Во вставке не заполнено или заполнено с ошибкой: ${field}.`)
  })

  it.each(['javascript:alert(1)', 'http://example.com', '//evil.com', 'data:text/html,x'])(
    'in a link of a text: %s',
    async (url) => {
      const id = await first('events')
      const link = {
        type: 'link',
        version: 3,
        fields: { linkType: 'custom', url },
        children: [{ type: 'text', version: 1, text: 'Чай' }],
      }
      const data = { story: story({ ...paragraph(''), children: [link] }) }
      const saved = payload.update({ collection: 'events', id, data })
      await expect(saved).rejects.toHaveProperty(
        'data.errors.0.message',
        expect.stringMatching(/^В тексте есть ссылка с ошибкой/),
      )
    },
  )

  it.each([
    ['sand-therapy', undefined],
    ['Песок', ['slug']],
    ['sand/../admin', ['slug']],
  ])('in the address of a page "%s"', async (slug, expected) => {
    const id = await first('methods')
    expect(await problem(payload.update({ collection: 'methods', id, data: { slug } }))).toEqual(
      expected,
    )
  })

  it('in the address of a page that another one has, even in a draft', async () => {
    const id = await first('methods')
    const { slug } = await payload.findByID({ collection: 'methods', id })
    const data = { title: 'Copy', slug } as never

    expect(await problem(payload.create({ collection: 'methods', data, draft: true }))).toEqual([
      'slug',
    ])
    expect(await problem(payload.update({ collection: 'methods', id, data: { slug } }))).toBe(
      undefined,
    )
  })

  it.each([
    [{ telegram: 'https://t.me/name' }, undefined],
    [{ telegram: 't.me/name' }, ['telegram']],
    [{ telegram: 'javascript:alert(1)' }, ['telegram']],
    [{ telegramGroup: 'https://t.me/+AbCdEf123' }, undefined],
    [{ telegramGroup: '' }, undefined],
    [{ telegramGroup: 'javascript:alert(1)' }, ['telegramGroup']],
    [{ hours: { days: ['Monday' as const], opens: '25:00', closes: '19:00' } }, ['hours.opens']],
  ])('in the contacts %o', async (data, expected) => {
    expect(await problem(payload.updateGlobal({ slug: 'contacts', data }))).toEqual(expected)
  })

  it.each([
    ['https://example.com', undefined],
    ['/prices', undefined],
    ['/', undefined],
    ['mailto:name@example.com', undefined],
    ['javascript:alert(1)', ['content']],
    ['//example.com', ['content']],
    ['/\\example.com', ['content']],
  ])('in a link "%s"', async (url, expected) => {
    const link = {
      type: 'link',
      version: 3,
      children: [{ type: 'text', version: 1, text: 'link' }],
      fields: { linkType: 'custom', newTab: false, url },
    }
    const root = {
      type: 'root',
      version: 1,
      indent: 0,
      format: '' as const,
      direction: null,
      children: [{ type: 'paragraph', version: 1, children: [link] }],
    }
    expect(
      await problem(payload.updateGlobal({ slug: 'rules', data: { content: { root } } })),
    ).toEqual(expected)
  })
})
