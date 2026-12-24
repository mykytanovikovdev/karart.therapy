/** Pixels of the thread between two neighbouring places of a schedule. */
export const STEP = 6

/** How many times faster than the page the needle may go, and the same for the end, where the page is over soon. */
const SPEED = 1.9
const SPEED_AT_THE_END = 3

/** Changes of pace are spread over this many steps on both sides. */
const SOFTNESS = 22

export const clamp = (value: number, from = 0, to = 1) => Math.min(to, Math.max(from, value))

/** How much of the way between two scroll positions is behind. */
export const shareOf = (position: number, from: number, to: number) =>
  clamp((position - from) / (to - from))

/**
 * Scroll positions at which the needle is at every step of the thread. `due` has the positions at which
 * the steps cross the reading line. A thread that goes sideways or up needs more time than that, so
 * it starts a little earlier and ends a little later: the needle never rushes.
 */
export function schedule(due: number[], last = Infinity): number[] {
  const pace = STEP / SPEED

  let highest = -Infinity
  const inOrder = due.map((position) => {
    highest = Math.min(last, Math.max(highest, position))
    return highest
  })

  let previous = -Infinity
  const late = inOrder.map((position) => {
    previous = Math.max(position, previous + pace)
    return previous
  })

  let next = Infinity
  const early = [...inOrder]
    .reverse()
    .map((position) => {
      next = Math.min(position, next - pace)
      return next
    })
    .reverse()

  const count = due.length
  const isLate = (late.at(-1) ?? 0) + (early.at(-1) ?? 0) > 2 * last
  const middle = late.map((position, index) => {
    const mean = (position + (early[index] ?? position)) / 2
    const latest = last - ((count - 1 - index) * STEP) / SPEED_AT_THE_END
    return isLate ? Math.min(mean, latest) : mean
  })

  return keepOrder(soften(middle))
}

function soften(positions: number[]): number[] {
  const sums = [0]
  for (const position of positions) sums.push((sums.at(-1) ?? 0) + position)

  return positions.map((position, index) => {
    const radius = Math.min(SOFTNESS, index, positions.length - 1 - index)
    const sum = (sums[index + radius + 1] ?? 0) - (sums[index - radius] ?? 0)
    return radius > 0 ? sum / (2 * radius + 1) : position
  })
}

function keepOrder(positions: number[]): number[] {
  let previous = -Infinity
  return positions.map((position) => {
    previous = Math.max(position, previous + STEP / (SPEED_AT_THE_END * 1.2))
    return previous
  })
}

/** Which share of a thread is drawn at a scroll position. The places of the schedule are evenly spread. */
export function drawnShare(positions: number[], position: number): number {
  const count = positions.length - 1
  let low = 0
  let high = count
  if (position <= (positions[low] ?? 0)) return 0
  if (position >= (positions[high] ?? 0)) return 1

  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((positions[middle] ?? 0) <= position) low = middle
    else high = middle
  }
  return (low + shareOf(position, positions[low] ?? 0, positions[high] ?? 0)) / count
}

/** In screen heights: a ready drawing stays for a while and then gives way to the next one. */
const HOLD = 0.2
const FADE = 0.13
const BEFORE_LEAVING = 0.1

/** Scroll positions at which a drawing starts, is ready, begins to fade and is gone. */
export interface Turn {
  start: number
  ready: number
  leaving: number
  end: number
}

/** The drawings share the scroll between two positions, all at the same pace. */
export function takeTurns(lengths: number[], from: number, to: number, screen: number): Turn[] {
  const pauses = (lengths.length - 1) * (HOLD + FADE) + BEFORE_LEAVING
  const pace = (to - from - pauses * screen) / lengths.reduce((sum, length) => sum + length, 0)

  let start = from
  return lengths.map((length, index) => {
    const isLast = index === lengths.length - 1
    const ready = start + length * pace
    const leaving = isLast ? to : ready + HOLD * screen
    const turn = { start, ready, leaving, end: isLast ? to : leaving + FADE * screen }
    start = turn.end
    return turn
  })
}
