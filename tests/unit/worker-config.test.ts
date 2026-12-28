import { expect, it } from 'vitest'
import { unstable_readConfig } from 'wrangler'

it('keeps the address of the bot, which contains its token, out of the traces', () => {
  const { observability } = unstable_readConfig({ config: 'wrangler.jsonc' })
  expect(observability?.traces?.enabled).toBe(false)
})
