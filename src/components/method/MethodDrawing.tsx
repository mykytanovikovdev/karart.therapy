import { LineDrawing } from '@/components/page/LineDrawing'
import { ground } from '@/components/page/pictures'
import type { Method } from '@/payload-types'

import { drawings } from './drawings'

interface MethodDrawingProps {
  theme: Method['theme']
  /** Draws the thread under it, too. */
  hasThread?: boolean
}

export function MethodDrawing({ theme, hasThread }: MethodDrawingProps) {
  const { top, line, details } = drawings[theme]
  const shapes = [
    ...(hasThread ? [{ path: ground }] : []),
    ...details.map(({ isOutlined, ...shape }) => ({ ...shape, isPlain: !isOutlined })),
    { path: line },
  ]

  return <LineDrawing top={top} shapes={shapes} />
}
