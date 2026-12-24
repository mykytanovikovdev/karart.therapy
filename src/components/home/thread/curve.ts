export type Point = [x: number, y: number]

const format = (value: number) => String(Math.round(value * 10) / 10)
const pair = ([x, y]: Point) => `${format(x)},${format(y)}`
const between = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
]
const knot = (a: Point, b: Point) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])))

/** The handle of a Bézier curve at `at`, on the side of `next`: a centripetal Catmull–Rom spline. */
function handle(previous: Point, at: Point, next: Point): Point {
  const before = knot(previous, at)
  const after = knot(at, next)
  const axis = (k: 0 | 1) =>
    (before ** 2 * next[k] -
      after ** 2 * previous[k] +
      (2 * before ** 2 + 3 * before * after + after ** 2) * at[k]) /
    (3 * before * (before + after))
  return [axis(0), axis(1)]
}

/** A smooth SVG path through all the points, without cusps and loops of its own. */
export function smooth(points: Point[]): string {
  const [start, ...rest] = points
  if (!start) return ''

  const curves = rest.map((to, index) => {
    const from = points[index] ?? start
    const previous = points[index - 1]
    const next = points[index + 2]
    const first = previous ? handle(previous, from, to) : between(from, to, 1 / 3)
    const second = next ? handle(next, to, from) : between(to, from, 1 / 3)
    return `C${pair(first)} ${pair(second)} ${pair(to)}`
  })
  return `M${pair(start)}${curves.join('')}`
}

/** One turn around an ellipse, from its top. */
export const ring = ([x, y]: Point, [rx, ry]: Point, isClockwise: boolean): Point[] =>
  Array.from({ length: 73 }, (_, index) => {
    const angle = ((isClockwise ? index : -index) / 72) * 2 * Math.PI - Math.PI / 2
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)]
  })

/** The same for the same seed: the thread must not jump when the page is measured again. */
const pseudoRandom = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

interface Wave {
  x: number
  from: number
  to: number
  swing: number
  step: number
  seed: number
}

/** Down a lane like a line drawn by hand, not by a ruler. */
export function wave({ x, from, to, swing, step, seed }: Wave): Point[] {
  const count = Math.max(1, Math.round((to - from) / step))
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1
    const side = number % 2 ? 1 : -1
    const shift = number === count ? 0 : side * swing * (0.6 + 0.8 * pseudoRandom(seed + number))
    return [x + shift, from + ((to - from) * number) / count]
  })
}
