import { expect, it } from 'vitest'
import { unstable_readConfig } from 'wrangler'

it('keeps the address of the bot, which contains its token, out of the traces', () => {
  const { observability } = unstable_readConfig({ config: 'wrangler.jsonc' })
  expect(observability?.traces?.enabled).toBe(false)
})

it('may send letters from the address that the site uses, and from no other', () => {
  const { send_email: mailers, vars } = unstable_readConfig({ config: 'wrangler.jsonc' })
  expect(mailers).toEqual([{ name: 'EMAIL', allowed_sender_addresses: [vars.LETTERS_FROM] }])
})

it('answers only on the domain of the site: another address would be a way around its rules', () => {
  const { workers_dev: hasTechnicalAddress, preview_urls: hasPreviews } = unstable_readConfig({
    config: 'wrangler.jsonc',
  })
  expect([hasTechnicalAddress, hasPreviews]).toEqual([false, false])
})
