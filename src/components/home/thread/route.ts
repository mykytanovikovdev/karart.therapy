import { DESKTOP, TABLET } from '@/components/site/media'

import { ring, wave, type Point } from './curve'

export interface Line {
  points: Point[]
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

/** Places of the elements that the thread goes by, in pixels from the corner of the page content. */
export function measure(root: HTMLElement) {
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
  const { width } = origin
  return { width, isWide: width >= DESKTOP, isPhone: width < TABLET, all, one }
}

export type Page = ReturnType<typeof measure>

/** Around the collage, past the messages and the text about art therapy. */
function toMethods({ isWide, all, one }: Page, margin: number, lane: number): Point[] {
  const collage = one('collage')
  const requests = one('requests')
  const chat = one('chat').left + 6
  const answer = one('answer')
  const section = one('art-therapy')
  const textLane = isWide ? one('highlight').left - 40 : margin

  const points: Point[] = [
    [collage.left + 26, collage.top + 33],
    [collage.left + 44, collage.top + 21],
    [collage.left + collage.width * 0.52, collage.top - 14],
    [collage.right + 12, collage.top + collage.height * 0.16],
    [collage.right - 17, collage.top + collage.height * 0.36 + 30],
    [collage.right + 14, collage.bottom - collage.height * 0.18],
    [collage.left + collage.width * 0.6, collage.bottom + 16],
    [collage.left - 24, collage.bottom + 36],
    [isWide ? chat : margin, requests.top + 40],
  ]

  // On a phone it keeps to the margin until it has passed the heading.
  if (!isWide) {
    const title = one('requests-title')
    points.push([margin - 2, title.y], [margin + 2, title.bottom + 4])
  }

  // One easy wave that dips under the edge of every message.
  all('message').forEach((message, index) => {
    points.push([chat - (index % 2 ? 0 : 4), message.top - 6], [message.left + 8, message.y])
  })
  points.push(
    [answer.left - 20, answer.top - 6],
    [answer.left + 16, answer.y],
    [answer.left - 10, answer.bottom + 26],
    [isWide ? chat : margin, requests.bottom - 10],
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
      [(textLane + lane) / 2, turn + 48],
      [lane, section.bottom - 34],
    )
  } else {
    const to = section.bottom - 40
    points.push(...wave({ x: lane, from: section.top + 40, to, swing: 5, step: 130, seed: 3 }), [
      lane,
      section.bottom - 24,
    ])
  }
  points.push([lane, section.bottom])
  return points
}

/** Past the drawings: this is how it goes when it does not draw them itself. */
const pastMethods = ({ isWide, one }: Page, margin: number, lane: number): Point[] =>
  wave({
    x: lane,
    from: one('methods').top,
    to: one('methods').bottom,
    // Narrow margins leave less room to swing.
    swing: isWide ? Math.min(14, margin * 0.6) : 7,
    step: 160,
    seed: 9,
  })

function toFirstStep({ isWide, all, one }: Page, lane: number): Point[] {
  const { top } = one('steps')
  const title = one('steps-title')
  const [step] = all('step')
  if (!step) return []

  if (!isWide) {
    return [
      [lane, top],
      [lane, top + 30],
      [lane - 3, title.top],
      [lane + 1, title.bottom + 2],
      [step.x - 8, step.y - 12],
      [step.x, step.y],
    ]
  }
  const across = step.x - lane
  const down = step.y - top
  return [
    [lane, top],
    [lane, top + down * 0.25],
    [lane + across * 0.35, top + down * 0.55],
    [lane + across * 0.9, top + down * 0.82],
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
function toBow({ width, isWide, all, one }: Page): [ribbon: Point[], bow: Point[]] {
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

interface Route {
  /** Down to the drawings. */
  upper: Line[]
  /** From the drawings to the bow, which is the last line. */
  lower: Line[]
  /** The bow is tied here. */
  knot: Point
}

const marginOf = ({ isPhone, one }: Page) => (isPhone ? 26 : one('hero').left - 30)

const laneInMargin = (page: Page) => marginOf(page) + (page.isPhone ? 8 : 0)

/** The way over the page. `sceneLane` is where it enters and leaves the scene with the drawings. */
export function route(page: Page, sceneLane?: number): Route {
  const margin = marginOf(page)
  const lane = sceneLane ?? laneInMargin(page)
  const upper = toMethods(page, margin, lane)
  if (sceneLane === undefined && page.all('methods').length > 0) {
    upper.push(...pastMethods(page, margin, lane))
  }
  const [ribbon, bow] = toBow(page)

  return {
    upper: [{ points: upper }],
    lower: [
      { points: toFirstStep(page, lane) },
      { points: throughSteps(page), isDashed: true },
      { points: ribbon },
      { points: bow },
    ],
    knot: bow[0] ?? [0, 0],
  }
}

/** Between the words and the drawing where they stand side by side, otherwise in the margin. */
export const laneOfScene = (page: Page): number =>
  page.isWide ? (page.one('method-words').right + page.one('drawing').left) / 2 : laneInMargin(page)

/**
 * Inside the scene, which stands still while the page goes on: from its top to the place where every
 * drawing starts, and from there to its bottom. `size` is the width of a drawing.
 */
export function throughScene(
  isWide: boolean,
  lane: number,
  [x, y]: Point,
  size: number,
  height: number,
): [entry: Line[], exit: Line[]] {
  const entry: Point[] = isWide
    ? [
        [lane, 0],
        [lane, 44],
        [lane + 20, height * 0.18],
        [lane - 18, y - size * 0.68],
        [lane + 14, y - size * 0.36],
        [x - 60, y - 6],
        [x - 24, y],
        [x, y],
      ]
    : [
        [lane, 0],
        [lane, 40],
        [lane + 7, y * 0.3],
        [lane - 4, y * 0.5],
        [lane + 6, y * 0.72],
        [lane + 16, y - 40],
        [lane + 40, y - 8],
        [x - 20, y],
        [x, y],
      ]
  const rest = height - y
  const exit: Point[] = isWide
    ? [
        [x, y],
        [x - 22, y],
        [x - 50, y + 20],
        [lane + 18, y + rest * 0.45],
        [lane, height - 44],
        [lane, height],
      ]
    : [
        [x, y],
        [x - 22, y],
        [x - 44, y + 8],
        [lane + 8, y + 16],
        [lane - 3, y + rest * 0.5],
        [lane, height - 30],
        [lane, height],
      ]
  return [[{ points: entry }], [{ points: exit }]]
}
