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
