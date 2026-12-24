import { describe, expect, it } from 'vitest'

import { ring, smooth, wave } from '@/components/home/thread/curve'

const numbers = (path: string) => (path.match(/-?[\d.]+/g) ?? []).map(Number)

describe('the thread', () => {
  it('goes through every point, even if two of them are the same', () => {
    const path = smooth([
      [0, 0],
      [10, 20],
      [10, 20],
      [30, 5],
    ])
    expect(path).toMatch(/^M0,0C\S+ \S+ 10,20C\S+ \S+ 10,20C\S+ \S+ 30,5$/)
    expect(numbers(path).every(Number.isFinite)).toBe(true)
  })

  it('takes the same way every time and comes back to its lane', () => {
    const lane = { x: 26, from: 100, to: 900, swing: 7, step: 160, seed: 9 }
    expect(wave(lane)).toEqual(wave(lane))
    expect(wave(lane).at(-1)).toEqual([26, 900])
    expect(wave(lane).every(([x]) => Math.abs(x - 26) <= 7 * 1.4)).toBe(true)
  })

  it('goes once around the button, from the top to the top', () => {
    const [first, ...rest] = ring([100, 50], [40, 20], true)
    expect(first).toEqual([100, 30])
    expect(rest[17]?.[0]).toBeCloseTo(140)
    expect(rest.at(-1)?.[0]).toBeCloseTo(100)
  })
})
