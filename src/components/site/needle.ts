type Point = readonly [x: number, y: number]

/** How far to both sides the direction is measured. */
const STEP = 2

/** Puts NeedleShape on a line of this length, along its direction. */
export function needleTransform(
  pointAt: (length: number) => Point,
  length: number,
  at: number,
): string {
  const [x, y] = pointAt(at)
  const [fromX, fromY] = pointAt(Math.max(0, at - STEP))
  const [toX, toY] = pointAt(Math.min(length, at + STEP))
  const angle = (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI
  return `translate(${x} ${y}) rotate(${angle})`
}
