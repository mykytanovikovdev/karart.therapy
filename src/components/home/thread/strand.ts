import { cut, type Point } from './curve'
import type { Line } from './route'
import { clamp } from './schedule'
import styles from './Thread.module.scss'

/** Only the short piece at the needle is painted again in a frame. */
const PIECE = 260

const DASH = 10
const GAP = 8

/** A length of the thread that can be drawn up to any place. */
export interface Strand {
  group: SVGElement
  length: number
  draw: (length: number) => void
  /** In pixels of the canvas. */
  pointAt: (length: number) => Point
}

interface Piece {
  lines: SVGPathElement[]
  from: number
  length: number
  isDashed?: boolean
}

function create<Name extends keyof SVGElementTagNameMap>(name: Name, parent: SVGElement) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name)
  parent.appendChild(element)
  return element
}

const dashes = (shown: number) =>
  `${`${DASH} ${GAP} `.repeat(Math.floor(shown / (DASH + GAP)))}${Math.min(shown % (DASH + GAP), DASH)} 99999`

function drawPiece({ lines, length, isDashed }: Piece, shown: number) {
  for (const { style } of lines) {
    // A line of no length still has its round ends.
    style.visibility = shown > 0 ? '' : 'hidden'
    style.strokeDasharray = isDashed ? dashes(shown) : shown < length ? `${shown} ${length}` : ''
  }
}

function toStrand(group: SVGElement, pieces: Piece[], place = (point: Point) => point): Strand {
  const last = pieces.at(-1)
  const drawn = new Map<Piece, number>()

  return {
    group,
    length: last ? last.from + last.length : 0,
    draw(length) {
      for (const piece of pieces) {
        const shown = clamp(length - piece.from, 0, piece.length)
        if (drawn.get(piece) === shown) continue
        drawn.set(piece, shown)
        drawPiece(piece, shown)
      }
    },
    pointAt(length) {
      const piece = pieces.find(({ from, length: own }) => length <= from + own) ?? last
      const point = piece?.lines[0]?.getPointAtLength(length - piece.from)
      return place([point?.x ?? 0, point?.y ?? 0])
    },
  }
}

/** Adds new lines to a layer, one after another. */
export function sew(layer: SVGElement, lines: Line[]): Strand {
  const group = create('g', layer)
  const pieces: Piece[] = []
  let from = 0

  for (const { points, isDashed } of lines) {
    const part = create('g', group)
    for (const path of cut(points, isDashed ? Infinity : PIECE)) {
      const line = create('path', part)
      const shine = create('path', part)
      shine.setAttribute('class', styles.shine ?? '')
      for (const element of [line, shine]) element.setAttribute('d', path)
      const length = line.getTotalLength()
      pieces.push({ lines: [line, shine], from, length, isDashed })
      from += length
    }
  }
  return toStrand(group, pieces)
}

/** Takes the outline of a drawing that is already on the page. */
export function adopt(drawing: SVGSVGElement, canvas: Element): Strand {
  const lines = [...drawing.querySelectorAll<SVGPathElement>('[data-thread="line"]')]
  const box = drawing.getBoundingClientRect()
  const origin = canvas.getBoundingClientRect()
  const { x, y, width } = drawing.viewBox.baseVal
  const scale = box.width / width
  drawing.style.setProperty('--scale', String(scale))

  const outline = toStrand(
    drawing,
    [{ lines, from: 0, length: lines[0]?.getTotalLength() ?? 0 }],
    ([left, top]) => [
      box.left - origin.left + (left - x) * scale,
      box.top - origin.top + (top - y) * scale,
    ],
  )
  return {
    ...outline,
    length: outline.length * scale,
    draw: (length) => {
      outline.draw(length / scale)
    },
    pointAt: (length) => outline.pointAt(length / scale),
  }
}
