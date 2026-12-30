import { test as base, type TestInfo } from '@playwright/test'

export { expect } from '@playwright/test'

/** The limits count by address, so every test comes from its own, like different people do. */
export const addressOf = ({ testId }: TestInfo): string => {
  const group = (start: number, end?: number) => testId.slice(start, end).replace(/[^\da-f]/g, '0')
  return `2001:db8:${group(-8, -4)}:${group(-4)}::1`
}

export const test = base.extend({
  extraHTTPHeaders: ({ extraHTTPHeaders }, provide, testInfo) =>
    provide({ ...extraHTTPHeaders, 'cf-connecting-ip': addressOf(testInfo) }),
})
