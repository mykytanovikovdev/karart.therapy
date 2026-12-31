import type { SVGProps } from 'react'

import styles from './ThreadLine.module.scss'

/** The red thread along a path: the floss and the light on one side of it. */
export const ThreadLine = ({ className = '', ...path }: SVGProps<SVGPathElement>) => (
  <>
    <path {...path} className={`${styles.thread} ${className}`} />
    <path {...path} className={`${styles.shine} ${className}`} />
  </>
)
