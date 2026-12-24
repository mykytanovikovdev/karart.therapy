import { ring, smooth, wave, type Point } from './curve'

export interface Line {
  path: string
  isDashed?: boolean
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
  x: number
  y: number
}

const DESKTOP = 1040
const TABLET = 760

/** Places of the elements that the thread goes by, in pixels from the corner of the page content. */
function measure(root: HTMLElement) {
  const origin = root.getBoundingClientRect()
  const toBox = (element: Element): Box => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
    return {
      left: left - origin.left,
      right: right - origin.left,
      top: top - origin.top,
      bottom: bottom - origin.top,
      width,
      height,
      x: left - origin.left + width / 2,
      y: top - origin.top + height / 2,
    }
  }
  const all = (name: string) => Array.from(root.querySelectorAll(`[data-thread="${name}"]`), toBox)
  const one = (name: string): Box => {
    const [box] = all(name)
    if (!box) throw new Error(`The thread has lost "${name}".`)
    return box
  }
  return { width: origin.width, all, one }
}

type Page = ReturnType<typeof measure>

/** Around the collage, past the messages and the text down to the steps. */
function fromCollageToSteps({ width, all, one }: Page, margin: number): Point[] {
  const isWide = width >= DESKTOP
  const collage = one('collage')
  const requests = one('requests')
  const lane = one('chat').left + 6
  const answer = one('answer')
  const section = one('art-therapy')
  const start = one('steps')
  const textLane = isWide ? one('highlight').left - 40 : margin
  const lowerLane = width >= TABLET ? margin : margin + 8

  const points: Point[] = [
    [collage.left + 26, collage.top + 33],
    [collage.left + 44, collage.top + 21],
    [collage.left + collage.width * 0.52, collage.top - 14],
    [collage.right + 12, collage.top + collage.height * 0.16],
    [collage.right - 17, collage.top + collage.height * 0.36 + 30],
    [collage.right + 14, collage.bottom - collage.height * 0.18],
    [collage.left + collage.width * 0.6, collage.bottom + 16],
    [collage.left - 24, collage.bottom + 36],
    [isWide ? lane : margin, requests.top + 40],
  ]

  // On a phone it keeps to the margin until it has passed the heading.
  if (!isWide) {
    const title = one('requests-title')
    points.push([margin - 2, title.y], [margin + 2, title.bottom + 4])
  }

  // One easy wave that dips under the edge of every message.
  all('message').forEach((message, index) => {
    points.push([lane - (index % 2 ? 0 : 4), message.top - 6], [message.left + 8, message.y])
  })
  points.push(
    [answer.left - 20, answer.top - 6],
    [answer.left + 16, answer.y],
    [answer.left - 10, answer.bottom + 26],
    [isWide ? lane : margin, requests.bottom - 10],
    [textLane, section.top + 40],
  )

  if (isWide) {
    const turn = one('note').bottom
    points.push(
      ...wave({
        x: textLane,
        from: section.top + 40,
        to: turn + 14,
        swing: 13,
        step: 170,
        seed: 5,
      }),
      [(textLane + lowerLane) / 2, turn + 48],
      [lowerLane, section.bottom - 34],
    )
  } else {
    const to = section.bottom - 40
    points.push(
      ...wave({ x: lowerLane, from: section.top + 40, to, swing: 5, step: 130, seed: 3 }),
      [lowerLane, section.bottom - 24],
    )
  }
  points.push([lowerLane, section.bottom])

  // The methods lie between, unless none of them is published.
  if (start.top > section.bottom) {
    const lane = { x: lowerLane, from: section.bottom, to: start.top, step: 160, seed: 9 }
    // Narrow margins leave less room to swing.
    points.push(...wave({ ...lane, swing: isWide ? Math.min(14, margin * 0.6) : 7 }))
  }
  return points
}

function toFirstStep({ width, all, one }: Page, margin: number): Point[] {
  const { top } = one('steps')
  const title = one('steps-title')
  const [step] = all('step')
  if (!step) return []

  if (width < DESKTOP) {
    const lane = width >= TABLET ? margin : margin + 8
    return [
      [lane, top],
      [lane, top + 30],
      [lane - 3, title.top],
      [lane + 1, title.bottom + 2],
      [step.x - 8, step.y - 12],
      [step.x, step.y],
    ]
  }
  const across = step.x - margin
  const down = step.y - top
  return [
    [margin, top],
    [margin, top + down * 0.25],
    [margin + across * 0.35, top + down * 0.55],
    [margin + across * 0.9, top + down * 0.82],
    [step.x, step.y],
  ]
}

const throughSteps = ({ all }: Page): Point[] =>
  all('step').flatMap((step, index, steps): Point[] => {
    const next = steps[index + 1]
    const here: Point = [step.x, step.y]
    if (!next) return [here]
    return [here, [(step.x + next.x) / 2 + (index % 2 ? -12 : 12), (step.y + next.y) / 2]]
  })

/** Past the invitation, once around the button, and a bow on top of it. */
function toBow({ width, all, one }: Page): [ribbon: Point[], bow: Point[]] {
  const isWide = width >= DESKTOP
  const step = all('step').at(-1)
  const title = one('closing-title')
  const text = one('closing-text')
  const button = one('closing-button')
  if (!step) return [[], []]

  const radius: Point = [button.width / 2 + 18, button.height / 2 + 15]
  const [x, y]: Point = [button.x, button.y - radius[1]]
  const direction = isWide ? 1 : -1
  const side = isWide
    ? Math.min(width - 14, Math.max(title.right, text.right) + 46)
    : Math.max(11, Math.min(title.left, text.left) - 46)

  const ribbon: Point[] = [
    [step.x, step.y],
    [step.x - (isWide ? 4 : 12), step.bottom + 50],
    [isWide ? step.x : (step.x + side) / 2, one('steps').bottom - 20],
    [side, title.top - 6],
    [side + direction * 3, (title.top + text.bottom) / 2],
    [side - direction * 4, text.bottom + 10],
    [button.x + direction * radius[0] * 0.7, y - 24],
    [x + direction * 36, y - 6],
    ...ring([button.x, button.y], radius, !isWide),
  ]
  return [ribbon, BOW.map(([dx, dy]) => [x + dx, y + dy])]
}

/** From the knot: one end, both loops, the other end. */
const BOW: Point[] = [
  [0, 0],
  [-6, 10],
  [-14, 22],
  [-7, 11],
  [0, 0],
  [-16, -12],
  [-40, -30],
  [-60, -26],
  [-62, -8],
  [-44, 0],
  [-14, 2],
  [0, 0],
  [16, -12],
  [40, -30],
  [60, -26],
  [62, -8],
  [44, 0],
  [14, 2],
  [2, 4],
  [8, 13],
  [17, 24],
]

/** The whole way of the thread over the home page, piece by piece. */
export function route(root: HTMLElement): Line[] {
  const page = measure(root)
  const margin = page.width >= TABLET ? page.one('hero').left - 30 : 26
  const [ribbon, bow] = toBow(page)

  return [
    { path: smooth(fromCollageToSteps(page, margin)) },
    { path: smooth(toFirstStep(page, margin)) },
    { path: smooth(throughSteps(page)), isDashed: true },
    { path: smooth(ribbon) },
    { path: smooth(bow) },
  ]
}
