import { LineDrawing } from './LineDrawing'
import { ground, pictures } from './pictures'

/** Stands on the thread that goes from one edge of the screen to the other. */
export function Picture({ name }: { name: keyof typeof pictures }) {
  const { top, spot, lines } = pictures[name]
  const spots = spot ? [{ ...spot, isPlain: true }] : []

  return <LineDrawing top={top} shapes={[...spots, { path: ground }, ...lines]} />
}
