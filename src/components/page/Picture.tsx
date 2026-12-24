import type { ReactNode } from 'react'

import styles from './Picture.module.scss'
import { ground, pictures } from './pictures'

interface PictureProps {
  name: keyof typeof pictures
  /** Lies under the lines. */
  children?: ReactNode
}

/** A line drawing that stands on the thread. The thread goes from one edge of the screen to the other. */
export function Picture({ name, children }: PictureProps) {
  const { top, spot, lines } = pictures[name]

  return (
    <div className={styles.picture}>
      {children}
      <svg viewBox={`0 ${top} 400 ${392 - top}`} aria-hidden>
        {spot && <path d={spot.path} fill={spot.color} className={styles.spot} />}
        {[{ path: ground }, ...lines].map(({ path, ...fill }) => (
          <g key={path}>
            <path d={path} {...fill} />
            <path d={path} className={styles.shine} />
          </g>
        ))}
      </svg>
    </div>
  )
}
