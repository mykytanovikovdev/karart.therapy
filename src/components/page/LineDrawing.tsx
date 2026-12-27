import styles from './LineDrawing.module.scss'

interface Shape {
  path: string
  fill?: string
  /** Only a spot of color, without a line around it. */
  isPlain?: boolean
}

interface LineDrawingProps {
  /** Empty space above the picture. All of them are 400 wide and stand on the thread at the bottom. */
  top: number
  shapes: Shape[]
}

export const LineDrawing = ({ top, shapes }: LineDrawingProps) => (
  <svg viewBox={`0 ${top} 400 ${392 - top}`} className={styles.drawing} aria-hidden>
    {shapes.map(({ path, fill, isPlain }) =>
      isPlain ? (
        <path key={path} d={path} fill={fill} className={styles.plain} />
      ) : (
        <g key={path}>
          <path d={path} fill={fill} />
          <path d={path} className={styles.shine} />
        </g>
      ),
    )}
  </svg>
)
