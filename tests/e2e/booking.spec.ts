import type { APIRequestContext, Page, Route } from '@playwright/test'

import { SEND_REQUEST_PATH } from '@/lib/paths'
import type { VisitorRequest } from '@/payload-types'

import { changeHeaders, signIn } from './access'
import { sentMessages, telegram } from './telegram'
import { person, playTurnstile } from './turnstile'
import { addressOf, expect, test } from './visitor'

const answers = {
  contactMethod: 'email',
  contact: 'maria@example.com',
  preferredTime: 'По будням',
  consent: 'on',
  token: person,
}

/** Also deletes them: the tests of the admin panel count the requests that wait for an answer. */
async function takeRequests(request: APIRequestContext, baseURL: string | undefined, name: string) {
  const headers = await changeHeaders(request, baseURL)
  const params = { 'where[name][equals]': name }
  const response = await request.get('/api/requests', { params, headers })
  const { docs } = (await response.json()) as { docs: VisitorRequest[] }
  for (const { id } of docs) {
    expect((await request.delete(`/api/requests/${id}`, { headers })).ok()).toBe(true)
  }
  return docs
}

async function fillIn(page: Page, name: string) {
  await page.getByLabel('Как тебя зовут').fill(name)
  await page.getByText('WhatsApp', { exact: true }).click()
  await page.getByLabel('Твой номер в WhatsApp').fill('+995 555 00 00 00')
  await page.getByLabel('Email для подтверждения').fill('maria@example.com')
  await page.getByLabel('Когда тебе удобно встречаться').fill('В субботу утром')
  await page.getByRole('checkbox').check()
}

const sendButton = (page: Page) => page.getByRole('button', { name: 'Отправить заявку' })

test('several requests are deleted at once, and the others stay', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const nameOf = (number: number) => `Лишняя ${number} ${testInfo.project.name}`
  for (const number of [1, 2, 3]) {
    const response = await request.post(SEND_REQUEST_PATH, {
      form: { ...answers, name: nameOf(number), id: crypto.randomUUID() },
      headers: { origin: String(baseURL) },
    })
    expect(response.ok()).toBe(true)
  }

  await signIn(page)
  await page.goto('/admin/collections/requests')
  const row = (number: number) => page.getByRole('row').filter({ hasText: nameOf(number) })
  await row(1).getByRole('checkbox').click()
  await row(2).getByRole('checkbox').click()
  await expect(page.getByText('Выбрано: 2')).toBeVisible()
  // It would take along a request that nobody has seen yet.
  await expect(page.getByRole('button', { name: /Выбрать все/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Удалить' }).click()
  await expect(page.getByText('Заявки: 2. Удалить? Вернуть будет нельзя.')).toBeVisible()
  await page.getByRole('button', { name: 'Подтвердить' }).click()
  await expect(page.getByText('Удалено. Заявки: 2.')).toBeVisible()
  await expect(row(1)).toHaveCount(0)
  await expect(row(2)).toHaveCount(0)
  await expect(row(3)).toBeVisible()
  expect(await takeRequests(request, baseURL, nameOf(3))).toHaveLength(1)
})

test.describe('the form', () => {
  test('sends a request, and the page says thank you', async ({
    page,
    request,
    baseURL,
  }, testInfo) => {
    const name = `Форма ${testInfo.project.name}`
    await playTurnstile(page, person)
    const scripts: string[] = []
    page.on('request', (sent) => {
      if (sent.url().includes('challenges.cloudflare.com')) scripts.push(sent.url())
    })

    await page.goto('/')
    await page
      .locator('main')
      .getByRole('link', { name: 'Записаться на знакомство' })
      .first()
      .click()
    await expect(page).toHaveURL('/booking')
    await expect(page.getByText(/1\sчас, €10, очно или онлайн/)).toBeVisible()
    expect(scripts).toEqual([])

    await fillIn(page, name)
    expect(scripts).toHaveLength(1)
    await sendButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Спасибо, заявка у\u00a0меня')
    await expect(page.locator('form')).toHaveCount(0)

    const requests = await takeRequests(request, baseURL, name)
    expect(requests).toEqual([
      expect.objectContaining({
        contactMethod: 'whatsapp',
        contact: '+995 555 00 00 00',
        confirmationEmail: 'maria@example.com',
        status: 'new',
      }),
    ])
    const url = `${baseURL}/admin/collections/requests/${requests[0]?.id}`
    const message = expect.objectContaining({
      chat_id: telegram.chatId,
      text: `Новая заявка\nИмя: ${name}\nГде удобнее общаться: WhatsApp`,
      reply_markup: { inline_keyboard: [[{ text: 'Открыть заявку', url }]] },
    }) as unknown
    await expect.poll(() => sentMessages(request)).toContainEqual(message)
  })

  test('takes a request for an event from an adult without asking about the time or the reason', async ({
    page,
    request,
    baseURL,
  }, testInfo) => {
    const name = `Встреча ${testInfo.project.name}`
    await playTurnstile(page, person)
    await page.goto('/events')
    const event = page.locator('main li').filter({ hasText: 'Будущая встреча' })
    await event.getByRole('link', { name: 'Записаться' }).click()
    await expect(page).toHaveURL(/\/booking\/\d+$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Записаться на\u00a0встречу')
    await expect(page.getByText('Будущая встреча')).toBeVisible()
    await expect(page.locator('main').getByText('Выдуманная улица')).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')

    await page.getByLabel('Как тебя зовут').fill(name)
    await page.getByLabel('Твой ник или номер в Telegram').fill('@example_name')
    await page.getByRole('checkbox').check()
    for (const label of ['Когда тебе удобно', 'Кратко о запросе', 'Пол']) {
      await expect(page.getByLabel(label)).toHaveCount(0)
    }
    await expect(page.locator('form')).not.toContainText('о\u00a0запросе')

    const age = page.getByLabel('Сколько тебе лет')
    await sendButton(page).click()
    await expect(age).toBeFocused()
    await age.fill('17')
    await expect(age).toHaveAccessibleDescription(/^Я\sработаю только со\sвзрослыми от\s18\sлет$/)
    await age.fill('30')
    await sendButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Спасибо, заявка у\u00a0меня')
    expect(await takeRequests(request, baseURL, name)).toEqual([
      expect.objectContaining({
        purpose: expect.stringMatching(/^Будущая встреча, \d+ .+, 12:00–15:00$/),
        age: 30,
        preferredTime: null,
      }),
    ])
  })

  test('is closed for an event that is over', async ({ page }) => {
    const response = await page.goto('/booking/999999')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /^Запись на\sэту встречу закрыта/,
    )
    await page.locator('main').getByRole('link', { name: 'Смотреть анонсы' }).click()
    await expect(page).toHaveURL('/events')
  })

  test('shows that the request is on its way and sends it once', async ({ page }) => {
    await playTurnstile(page, person)
    const waiting: Route[] = []
    await page.route(`**${SEND_REQUEST_PATH}`, (route) => {
      waiting.push(route)
    })
    await page.goto('/booking')
    await fillIn(page, 'Мария')
    await sendButton(page).click()

    const progress = page.getByRole('status')
    await expect(progress).toHaveText('Отправляю заявку…')
    await expect(progress).toBeInViewport()
    await page.getByRole('button', { name: 'Отправляю' }).dispatchEvent('click')
    await waiting[0]?.fulfill({ json: { outcome: 'sent' } })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Спасибо, заявка у\u00a0меня')
    expect(waiting).toHaveLength(1)
  })

  test('names mistakes at their fields and takes them back', async ({ page }) => {
    await page.goto('/booking')
    await sendButton(page).click()

    const name = page.getByLabel('Как тебя зовут')
    await expect(name).toBeFocused()
    await expect(name).toHaveAccessibleDescription('Напиши, как к\u00a0тебе обращаться')
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(4)
    await name.fill('Мария')
    await expect(name).toHaveAccessibleDescription('')
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(3)
  })

  test('asks for an email once', async ({ page }) => {
    await page.goto('/booking')
    const forLetter = page.getByLabel('Email для подтверждения')
    await forLetter.fill('maria@')
    await sendButton(page).click()
    await expect(forLetter).toHaveAccessibleDescription(/^Напиши адрес почты полностью/)
    await page.getByText('Email', { exact: true }).click()
    await expect(page.getByLabel('Твой email')).toBeVisible()
    await expect(forLetter).toBeHidden()
    await page.locator('form').getByText('Telegram', { exact: true }).click()
    await expect(forLetter).toHaveValue('maria@')
  })

  test('names no mistake before the button is pressed', async ({ page }) => {
    await page.goto('/booking')
    await page.getByText('WhatsApp', { exact: true }).click()
    await page.getByLabel('Твой номер в WhatsApp').pressSequentially('+9')
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0)
  })

  test('sends corrected answers as another request, and the same ones as a copy', async ({
    page,
  }) => {
    await playTurnstile(page, person)
    const ids: string[] = []
    await page.route(`**${SEND_REQUEST_PATH}`, async (route) => {
      ids.push(/name="id"\s+([\da-f-]+)/.exec(route.request().postData() ?? '')?.[1] ?? '')
      await route.abort()
    })
    await page.goto('/booking')
    await fillIn(page, 'Мария')
    const send = async (attempt: number) => {
      await sendButton(page).click()
      await expect.poll(() => ids.length).toBe(attempt)
      await expect(page.locator('form').getByRole('alert')).toContainText('Проверь интернет')
    }
    await send(1)
    await send(2)
    await page.getByLabel('Твой номер в WhatsApp').fill('+995 555 11 11 11')
    await send(3)
    expect(ids[0]).toMatch(/^[\da-f-]{36}$/)
    expect(ids[1]).toBe(ids[0])
    expect(ids[2]).not.toBe(ids[0])
  })

  test('stops the check when the person leaves without sending', async ({ page }) => {
    await playTurnstile(page, person)
    await page.goto('/booking')
    await page.getByLabel('Как тебя зовут').fill('Мария')
    const removed = () => page.evaluate(() => (window as { removedChecks?: number }).removedChecks)
    await expect.poll(() => page.evaluate(() => 'turnstile' in window)).toBe(true)
    expect(await removed()).toBeUndefined()
    await page.getByRole('contentinfo').getByRole('link', { name: 'Контакты' }).click()
    await expect(page).toHaveURL('/contacts')
    await expect.poll(removed).toBe(1)
  })

  test('does not wait for ever when Cloudflare does not answer', async ({ page }) => {
    await page.clock.install()
    await page.route('https://challenges.cloudflare.com/**', () => undefined)
    await page.goto('/booking')
    await fillIn(page, 'Мария')
    await sendButton(page).click()
    await expect(page.getByRole('status')).toHaveText(/^Проверяю/)
    await page.clock.runFor(21_000)
    await expect(page.locator('form').getByRole('alert')).toContainText(
      'Не\u00a0получилось проверить',
    )
  })

  test('keeps the text and offers another way when it cannot send', async ({ page }) => {
    await playTurnstile(page)
    await page.goto('/booking')
    await fillIn(page, 'Мария')
    await sendButton(page).click()

    const problem = page.locator('form').getByRole('alert')
    await expect(problem).toContainText('Не\u00a0получилось проверить')
    await expect(problem.getByRole('link')).toHaveAttribute('href', 'https://t.me/example')
    await expect(page.getByLabel('Как тебя зовут')).toHaveValue('Мария')

    await playTurnstile(page, person)
    await page.reload()
    await fillIn(page, 'Мария')
    const refusals = [
      { json: { outcome: 'tooOften' }, text: 'Подожди минуту' },
      { json: { outcome: 'closed' }, text: 'форма больше не\u00a0принимает заявки' },
      { json: { outcome: 'eventClosed' }, text: 'Запись на\u00a0эту встречу закрыта' },
      { json: { outcome: 'unavailable' }, text: 'на\u00a0сайте что-то сломалось' },
      // The guard, and then Cloudflare itself.
      { json: { errors: [] }, text: 'на\u00a0сайте что-то сломалось' },
      { body: '<html>', text: 'на\u00a0сайте что-то сломалось' },
    ]
    for (const { text, ...response } of refusals) {
      await page.route(`**${SEND_REQUEST_PATH}`, (route) => route.fulfill(response), { times: 1 })
      await sendButton(page).click()
      await expect(problem).toContainText(text)
    }
    await page.route(`**${SEND_REQUEST_PATH}`, (route) => route.abort())
    await sendButton(page).click()
    await expect(problem).toContainText('Проверь интернет')
    await expect(page.getByLabel('Как тебя зовут')).toHaveValue('Мария')
  })

  test('that breaks leaves the site around it and a way to try again', async ({ page }) => {
    await playTurnstile(page, person)
    await page.addInitScript(() => {
      window.scrollTo = () => {
        throw new Error('Made up by a test.')
      }
    })
    await page.route(`**${SEND_REQUEST_PATH}`, (route) =>
      route.fulfill({ json: { outcome: 'sent' } }),
    )
    await page.goto('/booking')
    await fillIn(page, 'Мария')
    await sendButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страница не\u00a0открылась')
    await expect(page.getByRole('banner')).toBeVisible()
    await page.getByRole('button', { name: 'Попробовать ещё раз' }).click()
    await expect(page.locator('form')).toBeVisible()
  })
})

test('scripts in the answers stay a text in the admin panel', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const attack = `<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>`
  const name = `${attack}${testInfo.project.name}`
  const response = await request.post(SEND_REQUEST_PATH, {
    multipart: {
      ...answers,
      name,
      contactMethod: 'telegram',
      contact: 'javascript:window.hacked=1',
      preferredTime: attack,
      message: `"'>${attack}`,
    },
    headers: { origin: String(baseURL) },
  })
  expect(response.status()).toBe(200)

  await signIn(page)
  await page.goto('/admin/collections/requests')
  await page.getByRole('link', { name }).click()
  await expect(page.getByText(`"'>${attack}`)).toBeVisible()
  await expect(page.locator('[href^="javascript:"], img[src="x"]')).toHaveCount(0)
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false)
  expect(await takeRequests(request, baseURL, name)).toHaveLength(1)
})

test('programs cannot send a request around the form', async ({ request, baseURL }, testInfo) => {
  const name = `Программа ${testInfo.project.name}`
  const send = (form: Record<string, string>, address: string, origin = String(baseURL)) =>
    request.post(SEND_REQUEST_PATH, {
      multipart: { ...answers, name, ...form },
      headers: { origin, 'cf-connecting-ip': address },
    })
  const own = addressOf(testInfo)
  const other = own.replace('2001', '2002')

  expect((await send({}, own, 'https://evil.com')).status()).toBe(403)
  for (const difference of [{ success: false }, { action: 'login' }, { hostname: 'evil.com' }]) {
    const token = JSON.stringify({ ...(JSON.parse(person) as object), ...difference })
    expect((await send({ token }, own)).status()).toBe(403)
  }
  expect((await send({}, own)).status()).toBe(429)
  expect((await send({ subject: 'Buy' }, other)).status()).toBe(200)
  expect(await takeRequests(request, baseURL, name)).toEqual([])

  expect((await send({}, other)).status()).toBe(200)
  expect(await takeRequests(request, baseURL, name)).toHaveLength(1)
})
