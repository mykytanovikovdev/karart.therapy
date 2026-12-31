import { expect, it } from 'vitest'

import { writeLetter } from '@/lib/requests/letter'

const contacts = { telegram: 'https://t.me/example', instagram: 'https://instagram.com/a?b=1&c="' }
const event = {
  title: 'Группа <b>«Бережно»</b>',
  startsAt: '2099-01-16T14:00:00.000Z',
  endsAt: '2099-01-16T17:00:00.000Z',
}

it('says that a request for the first meeting has arrived', () => {
  const { text } = writeLetter({ sender: 'Анна Примерова', contacts })
  expect(text).toContain('Твоя заявка на знакомство дошла. Я скоро свяжусь с тобой')
  expect(text).toContain('Telegram: https://t.me/example\n')
  expect(text).toContain('Анна Примерова')
})

it('names the event and its time, but not on a locked phone', () => {
  const { subject, text } = writeLetter({ sender: 'Анна Примерова', contacts, event })
  expect(text).toContain(`${event.title}\n16 января, пятница, 18:00–21:00`)
  expect(text.indexOf(event.title)).toBeGreaterThan(100)
  expect(text).not.toContain('знакомство')
  expect(subject).toBe('Заявка получена')
})

it('shows what an editor typed as a text', () => {
  const { html } = writeLetter({ sender: 'Анна & <i>', contacts, event })
  expect(html).not.toMatch(/<b>|<i>/)
  expect(html).toContain('href="https://instagram.com/a?b=1&#38;c=&#34;"')
})

it('offers no other way to write while there is none', () => {
  const { text, html } = writeLetter({ sender: 'Анна Примерова' })
  expect(text).not.toContain('Если захочешь')
  expect(html).not.toMatch(/<a |undefined/)
})
