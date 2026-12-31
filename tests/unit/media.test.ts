import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { MOTION } from '@/components/home/thread/media'
import { needleTransform } from '@/components/site/needle'
import { onDesktop, onTablet } from '@/components/site/media'

it('styles and scripts change the layout and the motion under the same conditions', () => {
  const mixins = readFileSync('src/styles/_mixins.scss', 'utf8')
  expect(mixins).toContain(`@mixin tablet {\n  @media ${onTablet} {`)
  expect(mixins).toContain(`@mixin desktop {\n  @media ${onDesktop} {`)
  expect(mixins).toContain(`$motion: '${MOTION}'`)
})

it('the needle lies along the line, also at its ends', () => {
  const down = (length: number) => [10, length] as const
  expect(needleTransform(down, 100, 50)).toBe('translate(10 50) rotate(90)')
  expect(needleTransform(down, 100, 0)).toBe('translate(10 0) rotate(90)')
  expect(needleTransform(down, 100, 100)).toBe('translate(10 100) rotate(90)')
})
