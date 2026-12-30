import type { Page } from '@playwright/test'
import { unstable_readConfig } from 'wrangler'

import type { EventItem, VisitorRequest } from '@/payload-types'

import { admin, jpeg } from '../fixtures'
import { photoFromPhone } from '../photo-from-phone'

import { accessHeaders } from './access'
import { copiedFiles } from './backup'
import { COPY_EVERY_NIGHT, EVERY_NIGHT, runSchedule } from './schedule'
import { sentMessages } from './telegram'
import { expect, test } from './visitor'

async function signIn(page: Page, email: string) {
  await page.setExtraHTTPHeaders(await accessHeaders(page.request, email))
}

test('a photo from a phone is published upright and without coordinates', async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  const blockedByPolicy: string[] = []
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) blockedByPolicy.push(message.text())
  })
  await signIn(page, admin.email)

  // Phones and people name files in Russian, with spaces.
  const name = `Моё фото ${testInfo.project.name}.jpg`
  await page.goto('/admin/collections/media/create')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: 'image/jpeg',
    buffer: photoFromPhone({ secret: 'GPS 41.6168N', orientation: 6 }),
  })
  await page.getByLabel('Что на фото').fill('Кисти на столе')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)

  const url = `/api/media/file/${encodeURIComponent(name)}`
  const visitor = await playwright.request.newContext({ baseURL })
  const file = await visitor.get(url)
  expect(file.status()).toBe(200)
  expect(file.headers()['content-type']).toBe('image/jpeg')
  expect((await file.body()).includes('GPS')).toBe(false)
  await visitor.dispose()

  // The stored picture is 16 by 8 and lies on its side.
  const size = await page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    return [image.naturalWidth, image.naturalHeight]
  }, url)
  expect(size).toEqual([8, 16])

  expect(blockedByPolicy).toEqual([])
})

test('the main place of a photo is set with a finger, a mouse or arrows', async ({
  page,
  hasTouch,
}) => {
  await signIn(page, admin.email)
  await page.goto('/admin/collections/media/create')
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: 'point.jpg', mimeType: 'image/jpeg', buffer: jpeg })

  const photo = page.getByRole('button', { name: /Главное место/ })
  await expect(photo).toHaveAccessibleName(/50% слева, 50% сверху/)
  // The picture is 16 by 8 pixels, so only the horizontal position is exact.
  const position = { x: 4, y: 1 }
  await (hasTouch ? photo.tap({ position }) : photo.click({ position }))
  await expect(photo).toHaveAccessibleName(/25% слева, [12]\d% сверху/)
  await photo.press('ArrowRight')

  await page.getByLabel('Что на фото').fill('Кисти на столе')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)
  await page.reload()
  await expect(photo).toHaveAccessibleName(/30% слева, [12]\d% сверху/)
})

test('a document can be downloaded by a visitor', async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  await signIn(page, admin.email)
  const name = `Согласие ${testInfo.project.name}.pdf`
  const buffer = Buffer.from('%PDF-1.4\nxref\n%%EOF')
  await page.goto('/admin/collections/documents/create')
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType: 'application/pdf', buffer })
  await page.getByLabel('Название').fill('Согласие')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/documents\/\d+/)

  const visitor = await playwright.request.newContext({ baseURL })
  const file = await visitor.get(`/api/documents/file/${encodeURIComponent(name)}`)
  expect(file.status()).toBe(200)
  expect(file.headers()['content-type']).toBe('application/pdf')
  expect((await file.body()).equals(buffer)).toBe(true)
  await visitor.dispose()
})

test.describe('far from Batumi', () => {
  test.use({ timezoneId: 'Europe/Lisbon' })

  test('an event is published with the time of Batumi', async ({ page }) => {
    await signIn(page, admin.email)
    await page.goto('/admin/collections/events/create')
    await page.getByLabel('Название').fill('Группа')
    for (const [field, value] of [
      ['startsAt', '10 января 2027, 12:00'],
      ['endsAt', '10 января 2027, 15:30'],
    ]) {
      const input = page.locator(`#field-${field} input`).first()
      await input.fill(value ?? '')
      await input.press('Enter')
    }
    await page.getByLabel('Цена в лари').fill('70')
    await page.getByLabel('Коротко о встрече').fill('Рисуем и разговариваем.')
    await page.locator('#action-save').click()
    await expect(page).toHaveURL(/\/admin\/collections\/events\/\d+/)
    await expect(page.getByText('Опубликовано').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Уже на сайте' })).toBeDisabled()
    await page.getByLabel('Цена в лари').fill('75')
    await expect(page.getByRole('button', { name: 'Опубликовать на сайте' })).toBeEnabled()

    const id = new URL(page.url()).pathname.split('/').at(-1)
    const headers = await accessHeaders(page.request, admin.email)
    const event = (await (
      await page.request.get(`/api/events/${id}`, { headers })
    ).json()) as EventItem
    expect(event).toMatchObject({
      _status: 'published',
      startsAt: '2027-01-10T08:00:00.000Z',
      endsAt: '2027-01-10T11:30:00.000Z',
    })
  })
})

test('the story of an event is written like in Word and looked at before publication', async ({
  page,
  context,
}, testInfo) => {
  const title = `Рассказ ${testInfo.project.name}`
  // The site opens in a tab of its own, and it needs the account, too.
  const headers = await accessHeaders(page.request, admin.email)
  await context.setExtraHTTPHeaders(headers)
  const { origin } = new URL(testInfo.project.use.baseURL ?? '')
  const created = await page.request.post('/api/events?draft=true', {
    data: {
      title,
      text: 'Коротко.',
      price: 10,
      startsAt: '2099-01-10T08:00:00.000Z',
      startsAt_tz: 'Asia/Tbilisi',
      endsAt: '2099-01-10T11:00:00.000Z',
      endsAt_tz: 'Asia/Tbilisi',
      _status: 'draft',
    },
    headers: { ...headers, origin },
  })
  const { doc } = (await created.json()) as { doc: EventItem }
  await page.goto(`/admin/collections/events/${doc.id}`)

  const editor = page.locator('.rich-text-lexical')
  const insert = async (name: string) => {
    await editor.locator('.fixed-toolbar .toolbar-popup__dropdown-blocks').click()
    await page.getByRole('button', { name, exact: true }).click()
  }
  await editor.locator('[contenteditable="true"]').first().click()
  await page.keyboard.type('Начнём с чая.')
  const insertions = editor.locator('.LexicalEditorTheme__block')
  await insert('Черта между частями')
  // Now the line itself is chosen, not a place in the text.
  await insertions.click()
  await insert('Вопрос с ответом')
  await expect(insertions).toHaveCount(2)
  await editor.locator('.field-type.text input').fill('Можно опоздать?')

  const publish = page.getByRole('button', { name: 'Опубликовать на сайте' })
  await publish.click()
  await expect(page.getByText('Рассказ о встрече → Ответ')).toBeVisible()
  await expect(publish).toBeEnabled()

  const [site] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Посмотреть на сайте' }).click(),
  ])
  await expect(site).toHaveURL(new RegExp(`/events/${doc.id}$`))
  await expect(site.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(site.getByText('Начнём с чая.')).toBeVisible()
  await site.getByText('Можно опоздать?').click()
  await expect(site.getByText('«Ответ» не заполнено')).toBeVisible()
  await site.close()

  // Both buttons are pressed while the last words are still on their way into the text.
  await editor.locator('.field-type.textarea textarea').fill('Наверное.')
  const [again] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Посмотреть на сайте' }).click(),
  ])
  await again.getByText('Можно опоздать?').click()
  await expect(again.getByText('Наверное.')).toBeVisible()
  await again.close()

  await editor.locator('.field-type.textarea textarea').fill('Конечно.')
  await publish.dblclick()
  await expect
    .poll(async () => {
      const saved = await page.request.get(`/api/events/${doc.id}?depth=0`, { headers })
      const { _status, story } = (await saved.json()) as EventItem
      return _status === 'published' && JSON.stringify(story)
    })
    .toContain('Конечно.')
})

test('an event cannot end before it begins', async ({ page }) => {
  await signIn(page, admin.email)
  await page.goto('/admin/collections/events/create')
  const input = (field: string) =>
    page.locator(`#field-${field} .react-datepicker__input-container input`)
  await input('startsAt').fill('16 января 2099, 18:00')
  await input('startsAt').press('Enter')
  await page.keyboard.press('Escape')

  await input('endsAt').click()
  const calendar = page.locator('#field-endsAt')
  const day = (number: string) =>
    calendar.locator(`.react-datepicker__day--${number}:not(.react-datepicker__day--outside-month)`)
  const time = (text: string) =>
    calendar.locator('.react-datepicker__time-list-item', { hasText: text })
  await expect(day('015')).toHaveAttribute('aria-disabled', 'true')
  await expect(day('016')).toHaveAttribute('aria-disabled', 'false')
  await expect(time('18:00')).toHaveAttribute('aria-disabled', 'true')
  await time('18:30').click()
  await expect(input('endsAt')).toHaveValue('16 января 2099, 18:30')
})

test('an editor works with photos but not with accounts', async ({ page }, testInfo) => {
  const email = `${testInfo.project.name}@example.com`
  await signIn(page, admin.email)
  await page.goto('/admin/collections/users/create')
  await page.getByLabel('Почта Google').fill(email)
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/users\/\d+/)

  await signIn(page, email)
  await page.goto('/admin')
  await expect(page.locator('a[href="/admin/collections/media"]').first()).toBeAttached()
  await expect(page.locator('a[href="/admin/collections/users"]')).toHaveCount(0)
  await expect(page.getByTitle('Выйти')).toHaveAttribute('href', '/cdn-cgi/access/logout')
  await page.goto('/admin/account')
  await expect(page.getByLabel('Почта Google')).toHaveValue(email)
})

test('a new request is read, answered and marked', async ({ page, baseURL }) => {
  await signIn(page, admin.email)
  await page.goto('/admin')
  await page.getByRole('link', { name: 'Новые заявки ждут ответа: 1' }).click()
  await expect(page.getByPlaceholder('Искать по полю «Имя»')).toBeVisible()
  await page.getByRole('link', { name: 'Мария Выдуманная' }).click()

  await expect(page.getByText('Хочу попробовать рисовать')).toBeVisible()
  const requestPath = new URL(page.url()).pathname.replace('/admin/collections', '')
  await expect(page.getByRole('link', { name: 'Написать в Telegram' })).toHaveAttribute(
    'href',
    'https://t.me/example_name',
  )
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Редактировать' })).toBeHidden()

  await page.getByText('Обработана', { exact: true }).click()
  // The button is disabled while it is still saving, too.
  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH')
  await page.locator('#action-save').click()
  expect((await saved).ok()).toBe(true)
  await page.goto('/admin')
  await expect(page.getByRole('link', { name: 'Новых заявок нет' })).toBeVisible()

  // The next browser starts with a new request, too.
  const headers = await accessHeaders(page.request, admin.email)
  const response = await page.request.patch(`/api${requestPath}`, {
    data: { status: 'new' },
    headers: { ...headers, origin: String(baseURL) },
  })
  expect(response.ok()).toBe(true)
})

test('requests older than 90 days are deleted at night', async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'There is one old request, and it is gone.')
  const headers = await accessHeaders(request, admin.email)
  const names = async () => {
    const response = await request.get('/api/requests?sort=name', { headers })
    return ((await response.json()) as { docs: VisitorRequest[] }).docs.map(({ name }) => name)
  }

  expect(await names()).toEqual(['Иван Примеров', 'Мария Выдуманная', 'Старая заявка'])
  await runSchedule(request, EVERY_NIGHT)
  expect(await names()).toEqual(['Иван Примеров', 'Мария Выдуманная'])
})

test('every schedule has its tasks, and one tells about a request once', async ({ request }) => {
  const { crons = [] } = unstable_readConfig({ config: 'wrangler.jsonc' }).triggers
  expect(crons).toContain(EVERY_NIGHT)
  for (const cron of crons) await runSchedule(request, cron)
  const texts = (await sentMessages(request)).map(({ text }) => text)
  expect(texts.filter((text) => text.includes('Мария Выдуманная'))).toHaveLength(1)
})

test('the site is copied to another storage at night', async ({ request }) => {
  await runSchedule(request, COPY_EVERY_NIGHT)
  const [database, ...rest] = await copiedFiles(request)
  expect(database).toMatch(/^database\/\d{4}-\d\d-\d\d\.json$/)
  expect(rest.some((name) => name.startsWith('files/'))).toBe(true)
})

test('the start page leads to everyday tasks and says where things are', async ({ page }) => {
  await signIn(page, admin.email)
  await page.goto('/admin')
  await expect(
    page.getByRole('link', {
      name: /^Цены: тексты страницы.+Сами цены — в разделе «Услуги и цены»/,
    }),
  ).toBeVisible()
  await page.getByRole('link', { name: /^Добавить анонс/ }).click()
  await expect(page).toHaveURL(/\/admin\/collections\/events\/create/)
  await expect(page.getByRole('button', { name: 'Опубликовать на сайте' })).toBeVisible()
  await page.getByLabel('Название').fill('Черновик')
  await page.getByRole('button', { name: 'Сохранить черновик' }).click()
  await expect(page).toHaveURL(/\/admin\/collections\/events\/\d+/)
  await page.getByLabel('Название').fill('Другое название')
  await page.getByRole('button', { name: 'Сохранить черновик' }).click()
  await expect(page.getByText('Черновик сохранён. На сайте его пока не видно.')).toBeVisible()
})

test('the menu follows the order of the site', async ({ page }) => {
  await signIn(page, admin.email)
  await page.goto('/admin')
  expect(await page.locator('.nav__link').allTextContents()).toEqual([
    'Заявки',
    'Главная',
    'Обо мне',
    'Направления',
    'Направления: общие тексты',
    'Услуги и цены',
    'Услуги: тексты страницы',
    'Цены: тексты страницы',
    'Анонсы',
    'Анонсы: тексты страницы',
    'Контакты',
    'Запись: тексты страницы',
    'Об арт-терапии',
    'Правила работы',
    'Политика конфиденциальности',
    'Фото',
    'Документы',
    'Аккаунты',
    'Общее для всего сайта',
  ])
})

test('a mistake in the address leaves the menu in place', async ({ page }) => {
  await signIn(page, admin.email)
  expect((await page.goto('/admin/nothing/here'))?.status()).toBe(404)
  await expect(page.locator('.nav__link').first()).toBeAttached()
})

test('lists show no technical controls, but several photos can still be chosen', async ({
  page,
  baseURL,
}, testInfo) => {
  await signIn(page, admin.email)
  const uploaded = await page.request.post('/api/media', {
    headers: { ...(await accessHeaders(page.request, admin.email)), origin: String(baseURL) },
    multipart: {
      file: { name: `choice-${testInfo.project.name}.jpg`, mimeType: 'image/jpeg', buffer: jpeg },
      _payload: JSON.stringify({ alt: 'Кисти на столе' }),
    },
  })
  expect(uploaded.status()).toBe(201)

  await page.goto('/admin/collections/media')
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Колонки|Фильтры/ })).toHaveCount(0)

  await page.goto('/admin/globals/contacts')
  await page.getByRole('button', { name: 'Выбрать из загруженных' }).click()
  await expect(page.getByRole('dialog').getByRole('checkbox').first()).toBeVisible()
})

test('a person without an account is told so', async ({ page }) => {
  await signIn(page, 'stranger@example.com')
  await page.goto('/admin')

  await expect(page.getByText('Для этой почты нет аккаунта')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Войти с другой почтой' })).toBeVisible()
})
