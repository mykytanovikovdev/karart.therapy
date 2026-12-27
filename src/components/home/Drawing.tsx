import type { Method } from '@/payload-types'

import styles from './Drawing.module.scss'
import { drawings } from '@/components/method/drawings'

export function Drawing({ theme }: { theme: Method['theme'] }) {
  const { top, line, details } = drawings[theme]

  return (
    <svg
      viewBox={`0 ${top} 400 ${396 - top}`}
      className={styles.drawing}
      aria-hidden
      data-thread="drawing"
    >
      <g data-thread="details">
        {details.map(({ path, fill, isOutlined }) => (
          <path key={path} d={path} fill={fill} className={isOutlined ? undefined : styles.plain} />
        ))}
      </g>
      <path d={line} data-thread="line" />
      <path d={line} data-thread="line" className={styles.shine} />
    </svg>
  )
}
