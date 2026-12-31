import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getEvent, getMethods, getPage, getServices, getUpcomingEvents } from '@/lib/content'
import { pagePaths, type PageSlug } from '@/lib/paths'

import { insertion, paragraph, story } from '../../scripts/seed/story'
import { createIssuer } from '../access-token'

const email = 'preview@example.com'
const team = { issuer: 'https://preview.cloudflareaccess.com', audience: 'our-application' }
const visit = vi.hoisted(() => ({ isPreview: false, headers: new Headers() }))

vi.mock('next/headers', () => ({
  draftMode: () => Promise.resolve({ isEnabled: visit.isPreview }),
  headers: () => Promise.resolve(visit.headers),
}))

const title = 'Ещё не готово'
const onlyTitle = 'Только название'

let payload: Payload
let signedIn: Headers

beforeAll(async () => {
  payload = await getPayload({ config })
  await payload.create({ collection: 'users', data: { email, role: 'editor' } })

  const issuer = await createIssuer()
  signedIn = new Headers({
    'cf-access-jwt-assertion': await issuer.sign({ ...team, email }),
  })
  vi.stubEnv('ZERO_TRUST_TEAM_DOMAIN', team.issuer)
  vi.stubEnv('ZERO_TRUST_AUD', team.audience)
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(issuer.certs)))
})

afterAll(async () => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  // Other files start from the same database.
  await payload.delete({ collection: 'users', where: { email: { equals: email } } })
  for (const collection of ['services', 'methods', 'events'] as const) {
    await payload.delete({ collection, where: { title: { in: [title, onlyTitle] } } })
  }
  await payload.destroy()
})

describe('a draft', () => {
  beforeAll(async () => {
    await payload.updateGlobal({ slug: 'about', data: { title }, draft: true })
    await payload.create({ collection: 'services', data: { title }, draft: true })
  })

  const isShown = async () => {
    const [page, services] = await Promise.all([getPage('about'), getServices()])
    return [page?.title === title, services.some((service) => service.title === title)]
  }

  it.each([
    ['the cookie of the preview but no account', true, () => new Headers()],
    ['an account but no preview', false, () => signedIn],
  ])('is hidden from a person with %s', async (_, isPreview, headers) => {
    Object.assign(visit, { isPreview, headers: headers() })
    expect(await isShown()).toEqual([false, false])
  })

  it('is shown to a signed-in person in the preview', async () => {
    Object.assign(visit, { isPreview: true, headers: signedIn })
    expect(await isShown()).toEqual([true, true])
  })

  it('needs only the cookie of Cloudflare Access on an open page, and a real one', async () => {
    const token = signedIn.get('cf-access-jwt-assertion') ?? ''
    for (const [cookie, isVisible] of [
      [`a=b; CF_Authorization=${token}; c=d`, true],
      [`CF_Authorization=${token.slice(0, -8)}AAAAAAAA`, false],
      [`other_CF_Authorization=${token}`, false],
    ] as const) {
      Object.assign(visit, { isPreview: true, headers: new Headers({ cookie }) })
      expect(await isShown()).toEqual([isVisible, isVisible])
    }
  })
})

describe('the page of an event', () => {
  let id: string
  beforeAll(async () => {
    const data = { title, story: story(paragraph('Тайна')) }
    id = String((await payload.create({ collection: 'events', data, draft: true })).id)
  })

  it('is hidden until published, also from the cookie of the preview without an account', async () => {
    for (const isPreview of [false, true]) {
      Object.assign(visit, { isPreview, headers: new Headers() })
      expect(await getEvent(id)).toBeUndefined()
    }
    Object.assign(visit, { isPreview: true, headers: signedIn })
    expect((await getEvent(id))?.title).toBe(title)
  })
})

describe('gaps of a draft', () => {
  beforeEach(() => Object.assign(visit, { isPreview: true, headers: signedIn }))

  it.each(Object.keys(pagePaths) as PageSlug[])('are named on the page %s', async (slug) => {
    await payload.updateGlobal({ slug, data: { title: '', lead: '' }, draft: true })

    expect(await getPage(slug)).toMatchObject({
      title: '«Заголовок страницы» не заполнено',
      lead: '«Вступление» не заполнено',
    })
  })

  it('are named inside sections and lists', async () => {
    const data = { reasons: { title: '', items: [{ title: 'Бережно' }] }, studies: { items: [] } }
    await payload.updateGlobal({ slug: 'art-therapy', data, draft: true })

    const page = await getPage('art-therapy')
    expect(page?.reasons.title).toBe('«Заголовок» не заполнено')
    expect(page?.reasons.items).toMatchObject([
      { title: 'Бережно', text: '«Пояснение» не заполнено' },
    ])
    expect(page?.studies.items).toEqual([])
  })

  it('are named in a formatted text', async () => {
    const data = { faq: { items: [{ question: 'Как начать?' }] } }
    await payload.updateGlobal({ slug: 'prices', data, draft: true })
    const answer = (await getPage('prices'))?.faq.items[0]?.answer
    expect(JSON.stringify(answer)).toContain('«Ответ» не заполнено')
  })

  it('are named in the insertions of a story', async () => {
    const data = {
      title,
      story: story(
        insertion('question', { question: 'Когда?' }),
        insertion('video'),
        insertion('gallery'),
      ),
    }
    const { id } = await payload.create({ collection: 'events', data, draft: true })
    const children = (await getEvent(String(id)))?.story?.root.children
    expect(children).toMatchObject([
      { fields: { question: 'Когда?', answer: '«Ответ» не заполнено' } },
      { fields: { url: '«Ссылка на видео» не заполнено', cover: null } },
      { fields: { photos: [] } },
    ])
  })

  it('do not hide a new entry', async () => {
    const title = onlyTitle
    for (const collection of ['methods', 'events'] as const) {
      await payload.create({ collection, data: { title }, draft: true })
    }

    expect(await getMethods()).toContainEqual(
      expect.objectContaining({
        title,
        theme: 'paint',
        lead: '«Коротко о направлении» не заполнено',
      }),
    )
    expect(await getUpcomingEvents()).toContainEqual(
      expect.objectContaining({
        title,
        price: '«Цена в лари» не заполнено',
        startsAt: '«Начало» не заполнено',
      }),
    )
  })
})
