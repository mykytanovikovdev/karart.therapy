import { laneOfScene, measure, route, throughScene, type Line, type Page } from './route'
import { drawnShare, schedule, shareOf, STEP, takeTurns, type Turn } from './schedule'
import { adopt, sew, type Strand } from './strand'

/** The needle works at this height of the screen, where people read. */
const READING_LINE = 0.66

/** Pixels of scroll in which the bow is pulled tight. */
const TIE = 70
const NEEDLE_LEAVES = 28

/** A phone hides its bars on the way, and then the page ends earlier. */
const GROWTH_OF_SCREEN = 1.35

export interface Scene {
  /** Above the top of the page: here the needle takes the thread. */
  start: number
  /** Pixels of the thread on a page that nobody has scrolled. */
  lengthAtTop: number
  turns: Turn[]
  render: (position: number) => void
}

type Actor = Scene['render']

/** Applies what depends on the scroll position, but only when it has changed. */
function actor<Value>(valueAt: (position: number) => Value, apply: (value: Value) => void): Actor {
  let last: Value | undefined
  return (position) => {
    const value = valueAt(position)
    if (value === last) return
    last = value
    apply(value)
  }
}

interface Canvas {
  layer: SVGGElement
  needle: SVGGElement
}

interface Part {
  strand: Strand
  needle: SVGGElement
  positions: number[]
  /** Pixels of scroll in which the needle leaves when the part is ready. */
  rest?: number
}

const findAll = <Type extends Element = HTMLElement>(root: Element, name: string) =>
  Array.from(root.querySelectorAll<Type>(`[data-thread="${name}"]`))

function findCanvas(root: Element): Canvas {
  const [layer] = findAll<SVGGElement>(root, 'layer')
  const [needle] = findAll<SVGGElement>(root, 'needle')
  if (!layer || !needle) throw new Error('The thread has no canvas.')
  return { layer, needle }
}

/** Gives the page back as it was without motion. */
export function reset(root: HTMLElement) {
  for (const layer of findAll(root, 'layer')) layer.replaceChildren()
  for (const name of ['message', 'answer', 'drawing', 'details', 'line', 'bar', 'needle']) {
    for (const element of findAll(root, name)) element.removeAttribute('style')
  }
}

/** Scroll positions at which the steps of a thread cross the reading line. */
function dueOf({ length, pointAt }: Strand, offset: number): number[] {
  const steps = Math.max(1, Math.ceil(length / STEP))
  return Array.from(
    { length: steps + 1 },
    (_, index) => pointAt((length * index) / steps)[1] + offset,
  )
}

/** Two pieces of one thread: the needle goes from the first to the second without a stop. */
function scheduleBoth(first: number[], second: number[], last?: number): [number[], number[]] {
  const positions = schedule([...first, ...second], last)
  return [positions.slice(0, first.length), positions.slice(first.length)]
}

/** The end of the page on the tallest screen that the browser may show. */
function lastScroll(): number {
  const screen = matchMedia('(pointer: coarse)').matches
    ? Math.max(innerHeight, Math.min(window.screen.height, innerHeight * GROWTH_OF_SCREEN))
    : innerHeight
  return document.body.getBoundingClientRect().height - screen
}

const drawPart = ({ strand, positions }: Part): Actor =>
  actor((position) => strand.length * drawnShare(positions, position), strand.draw)

/** Every canvas has a needle of its own, but the reader sees only one. */
function moveNeedle(parts: Part[]): Actor {
  const needles = new Set(parts.map(({ needle }) => needle))
  const fromLast = [...parts].reverse()

  return (position) => {
    const part = fromLast.find(({ positions: [start = 0] }) => position > start)
    for (const { style } of needles) style.opacity = '0'
    if (!part) return

    const { strand, needle, positions, rest } = part
    const end = positions.at(-1) ?? 0
    const length = strand.length * drawnShare(positions, position)
    const [x, y] = strand.pointAt(length)
    const [fromX, fromY] = strand.pointAt(Math.max(0, length - 2))
    const [toX, toY] = strand.pointAt(Math.min(strand.length, length + 2))
    const angle = (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI
    needle.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)
    needle.style.opacity = rest ? String(1 - shareOf(position, end, end + rest)) : '1'
  }
}

/** Messages arrive as the chat comes into view, but nothing disappears from the first screen. */
const showMessage = (message: HTMLElement, top: number, screen: number): Actor =>
  actor(
    (position) => (top < screen ? 1 : shareOf(position, top - 0.94 * screen, top - 0.8 * screen)),
    (share) => {
      message.style.opacity = String(share)
      message.style.transform = `translateY(${14 * (1 - share)}px)`
    },
  )

/** The bow gives in a little and springs back. */
const tieBow = ({ group }: Strand, [x, y]: [number, number], ready: number): Actor => {
  const bow = group.lastElementChild as SVGGElement
  bow.style.transformOrigin = `${x}px ${y}px`
  return actor(
    (position) => shareOf(position, ready, ready + TIE),
    (share) => {
      const slack = share < 0.4 ? share / 0.4 : (1 - share) / 0.6
      bow.style.transform = `scale(${1 - 0.1 * slack})`
    },
  )
}

/** A ready drawing gets its color and later fades, unless it is the last one. */
function colorDrawing(drawing: SVGSVGElement, { ready, leaving, end }: Turn, isLast: boolean) {
  const [details] = findAll<SVGGElement>(drawing, 'details')
  return [
    actor(
      (position) => shareOf(position, ready, ready + (leaving - ready) * 0.45),
      (share) => {
        if (details) details.style.opacity = String(share)
      },
    ),
    actor(
      (position) => (isLast ? 1 : 1 - shareOf(position, leaving, end)),
      (share) => {
        drawing.style.opacity = String(share)
      },
    ),
  ]
}

/** Shows the words of the direction that is being drawn. */
function switchWords(stage: HTMLElement, turns: Turn[]): Actor[] {
  const methods = findAll(stage, 'method')
  const tabs = findAll(stage, 'tab')
  const [everything] = findAll(stage, 'all-methods')

  return [
    actor(
      (position) =>
        turns.filter(({ leaving, end }) => position >= (leaving + end) / 2 && end > leaving).length,
      (active) => {
        methods.forEach((method, index) => method.toggleAttribute('data-active', index === active))
        tabs.forEach((tab, index) => {
          tab.setAttribute('aria-current', String(index === active))
        })
        everything?.toggleAttribute('data-active', active === turns.length - 1)
      },
    ),
    ...findAll(stage, 'bar').flatMap((bar, index) => {
      const turn = turns[index]
      if (!turn) return []
      return actor(
        (position) => shareOf(position, turn.start, turn.end),
        (share) => {
          bar.style.transform = `scaleX(${share})`
        },
      )
    }),
  ]
}

/** Lines on a canvas and the scroll positions at which their steps cross the reading line. */
type Sewn = Pick<Part, 'strand' | 'needle'> & { due: number[] }

interface Surroundings {
  page: Page
  screen: number
  /** The thread has to be ready at this scroll position. */
  last: number
  before: Sewn
  after: Sewn
  place: (lines: Line[], canvas: Canvas, top: number) => Sewn
}

/** The thread goes into the scene, draws the pictures there and goes on over the page. */
function throughStage(
  stage: HTMLElement,
  { page, screen, last, before, after, place }: Surroundings,
) {
  const canvas = findCanvas(stage)
  const drawings = findAll<SVGSVGElement>(stage, 'drawing')
  const outlines = drawings.map((drawing) => adopt(drawing, stage))
  const { top, bottom } = page.one('methods')
  const height = stage.offsetHeight

  const [entryLines, exitLines] = throughScene(
    page.isWide,
    laneOfScene(page),
    outlines[0]?.pointAt(0) ?? [0, 0],
    page.one('drawing').width,
    height,
  )
  const entry = place(entryLines, canvas, top)
  const exit = place(exitLines, canvas, bottom - height)
  const [untilScene, intoScene] = scheduleBoth(before.due, entry.due)
  const [outOfScene, untilEnd] = scheduleBoth(exit.due, after.due, last)

  const turns = takeTurns(
    outlines.map(({ length }) => length),
    intoScene.at(-1) ?? 0,
    outOfScene[0] ?? 0,
    screen,
  )
  const pictures = turns.flatMap(({ start, ready, leaving }, index): Part[] => {
    const strand = outlines[index]
    if (!strand) return []
    const rest = (leaving - ready) * 0.3
    return [{ strand, needle: canvas.needle, positions: [start, ready], rest }]
  })

  return {
    parts: [
      { ...before, positions: untilScene },
      { ...entry, positions: intoScene },
      ...pictures,
      { ...exit, positions: outOfScene },
      { ...after, positions: untilEnd, rest: NEEDLE_LEAVES },
    ],
    turns,
    actors: [
      ...drawings.flatMap((drawing, index) => {
        const turn = turns[index]
        return turn ? colorDrawing(drawing, turn, index === turns.length - 1) : []
      }),
      ...switchWords(stage, turns),
    ],
  }
}

/** No direction is published: the thread goes from the text straight to the steps. */
function pastStage({ before, after, last }: Surroundings) {
  const [untilSteps, untilEnd] = scheduleBoth(before.due, after.due, last)
  const parts: Part[] = [
    { ...before, positions: untilSteps },
    { ...after, positions: untilEnd, rest: NEEDLE_LEAVES },
  ]
  return { parts, turns: [], actors: [] }
}

/** Everything that moves on the page, as a function of the scroll position and of nothing else. */
export function buildScene(root: HTMLElement, screen: number): Scene {
  reset(root)
  const page = measure(root)
  const [stage] = findAll(root, 'stage')
  const canvas = findCanvas(root.querySelector(':scope > svg') ?? root)
  const { upper, lower, knot } = route(page, stage && laneOfScene(page))
  const offset = root.getBoundingClientRect().top + scrollY

  const place: Surroundings['place'] = (lines, { layer, needle }, top) => {
    const strand = sew(layer, lines)
    return { strand, needle, due: dueOf(strand, top + offset - READING_LINE * screen) }
  }
  const surroundings: Surroundings = {
    page,
    screen,
    last: Math.min(knot[1] + offset - 0.3 * screen, lastScroll() - TIE - 10),
    before: place(upper, canvas, 0),
    after: place(lower, canvas, 0),
    place,
  }
  const { parts, turns, actors } = stage
    ? throughStage(stage, surroundings)
    : pastStage(surroundings)

  const messages = [...findAll(root, 'message'), ...findAll(root, 'answer')]
  const act: Actor[] = [
    ...actors,
    ...parts.map(drawPart),
    moveNeedle(parts),
    tieBow(surroundings.after.strand, knot, parts.at(-1)?.positions.at(-1) ?? 0),
    ...messages.map((message) =>
      showMessage(message, message.getBoundingClientRect().top + scrollY, screen),
    ),
  ]

  const [opening] = parts
  return {
    start: opening?.positions[0] ?? 0,
    lengthAtTop: opening ? opening.strand.length * drawnShare(opening.positions, 0) : 0,
    turns,
    render: (position) => {
      for (const apply of act) apply(position)
    },
  }
}
