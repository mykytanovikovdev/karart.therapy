import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { sendMessage } from '@/lib/telegram'

const TOKEN = '1:unit-tests-only'
const button = { text: 'Open', url: 'https://example.com/1' }
const send = vi.fn<typeof fetch>()
const log = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', send)
  vi.stubEnv('TELEGRAM_BOT_TOKEN', TOKEN)
  vi.stubEnv('TELEGRAM_CHAT_ID', '42')
  vi.spyOn(console, 'error').mockImplementation(log)
  send.mockResolvedValue(Response.json({ ok: true }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  send.mockReset()
  log.mockReset()
})

it('sends words of a stranger as code, so they cannot become a link', async () => {
  expect(await sendMessage({ text: 'Имя: 🙂 evil.com', quote: '🙂 evil.com', button })).toBe(true)
  const [url, init] = send.mock.calls[0] ?? []
  expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`)
  expect(JSON.parse(init?.body as string)).toEqual({
    chat_id: '42',
    text: 'Имя: 🙂 evil.com',
    entities: [{ type: 'code', offset: 5, length: 11 }],
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[button]] },
  })
})

it('reports a failure without the token', async () => {
  send.mockRejectedValueOnce(new TypeError(`Failed to fetch /bot${TOKEN}/sendMessage`))
  expect(await sendMessage({ text: 'Text', button })).toBe(false)
  send.mockResolvedValueOnce(Response.json({ description: TOKEN }, { status: 403 }))
  expect(await sendMessage({ text: 'Text', button })).toBe(false)
  expect(log.mock.calls).toEqual([
    ['Telegram does not answer', 'TypeError'],
    ['Telegram refused a message', 403],
  ])
})
