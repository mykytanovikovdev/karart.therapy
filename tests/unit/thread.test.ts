import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { cut, ring, smooth, wave, type Point } from '@/components/home/thread/curve'
import { MOTION } from '@/components/home/thread/media'
import { drawnShare, schedule, STEP, takeTurns } from '@/components/home/thread/schedule'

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

  it('is the same line in one piece and in many', () => {
    const points: Point[] = [
      [0, 0],
      [0, 200],
      [50, 400],
      [0, 600],
    ]
    const pieces = cut(points, 250)
    expect(pieces).toHaveLength(2)
    expect(pieces.join('').replace(/(?!^)M[^C]+/g, '')).toBe(smooth(points))
  })
})

describe('the pace of the thread', () => {
  const steps = (positions: number[]) =>
    positions.slice(1).map((position, index) => position - (positions[index] ?? 0))

  it('keeps to the reading line where the thread goes straight down', () => {
    const due = Array.from({ length: 400 }, (_, index) => index * STEP)
    const positions = schedule(due)
    expect(positions[200]).toBeCloseTo(due[200] ?? 0)
  })

  it('never rushes along a line that goes sideways, and never goes back', () => {
    const down = Array.from({ length: 300 }, (_, index) => index * STEP)
    const sideways = Array.from({ length: 200 }, () => 300 * STEP)
    const further = down.map((position) => position + 300 * STEP)
    const pace = steps(schedule([...down, ...sideways, ...further]))
    expect(Math.min(...pace)).toBeGreaterThan(STEP / 2)
  })

  it('is ready before the page ends', () => {
    const due = Array.from({ length: 400 }, (_, index) => index * STEP)
    const positions = schedule(due, 1500)
    expect(positions.at(-1)).toBeLessThanOrEqual(1500.01)
    expect(Math.min(...steps(positions))).toBeGreaterThan(0)
  })

  it('gives every position one place on the thread', () => {
    const positions = [100, 200, 400]
    expect([0, 100, 150, 200, 300, 400, 900].map((at) => drawnShare(positions, at))).toEqual([
      0, 0, 0.25, 0.5, 0.75, 1, 1,
    ])
  })

  it('draws the pictures one after another, at one pace, up to the end of the scene', () => {
    const [first, second] = takeTurns([300, 600], 1000, 3000, 500)
    if (!first || !second) throw new Error('No turns')
    expect(first.start).toBe(1000)
    expect(second.start).toBe(first.end)
    expect(second.end).toBe(3000)
    expect(second.ready - second.start).toBeCloseTo(2 * (first.ready - first.start))
    expect(first.leaving).toBeGreaterThan(first.ready)
  })

  it('gives the whole scene to the only picture', () => {
    const [turn] = takeTurns([300], 1000, 2000, 500)
    expect(turn).toMatchObject({ start: 1000, leaving: 2000, end: 2000 })
    expect(turn?.ready).toBeLessThan(2000)
  })

  it('moves under the same condition in the styles and in the script', () => {
    expect(readFileSync('src/styles/_mixins.scss', 'utf8')).toContain(`$motion: '${MOTION}'`)
  })
})
