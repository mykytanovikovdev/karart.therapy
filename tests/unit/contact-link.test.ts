import { describe, expect, it } from 'vitest'

import { contactLink } from '@/lib/requests/contact-link'

describe('the button that answers a visitor', () => {
  it.each([
    ['telegram', '@example_name', 'https://t.me/example_name'],
    ['telegram', ' example_name ', 'https://t.me/example_name'],
    ['telegram', 'https://t.me/example_name', 'https://t.me/example_name'],
    ['telegram', '+995 555 00-00-00', 'https://t.me/+995555000000'],
    ['whatsapp', '+995 (555) 00.00.00', 'https://wa.me/995555000000'],
    ['phone', '+995 555 00 00 00', 'tel:+995555000000'],
    ['phone', '555 00 00 00', 'tel:555000000'],
    ['email', 'First.Name+site@mail.example.com', 'mailto:First.Name+site@mail.example.com'],
  ] as const)('%s: %s', (method, contact, url) => {
    expect(contactLink(method, contact)).toBe(url)
  })

  it.each([
    // Without the code of the country a messenger opens a chat with somebody else.
    ['telegram', '555 00 00 00'],
    ['whatsapp', '555 00 00 00'],
    ['telegram', 'https://evil.example/t.me/name'],
    ['telegram', 'https://t.me/name?start=1'],
    ['telegram', 'javascript:alert(1)'],
    ['whatsapp', 'напишите вечером'],
    ['phone', '+995555000000;ext=1'],
    ['email', 'name@example.com?bcc=other@example.com'],
    ['email', 'one@example.com,two.example.com'],
    ['email', 'other%40example.com%2Cname@example.com'],
    ['email', 'javascript:alert(1)@example.com'],
  ] as const)('is absent when the contact is not certain, %s: %s', (method, contact) => {
    expect(contactLink(method, contact)).toBeUndefined()
  })
})
