import { viewer } from '@/content/photo.ru'

import styles from './ThreadLoader.module.scss'

const LOOP =
  'M32 16C38 7 44 4 49 4a12 12 0 0 1 0 24C44 28 38 25 32 16S20 4 15 4a12 12 0 0 0 0 24C20 28 26 25 32 16Z'

/** The red thread runs along the sign of infinity on a piece of paper. */
export const ThreadLoader = ({ className }: { className?: string }) => (
  <div role="status" className={`${styles.loader} ${className ?? ''}`}>
    <svg viewBox="0 0 64 32" role="img" aria-label={viewer.loading}>
      <path d={LOOP} className={styles.way} />
      <path d={LOOP} pathLength={100} className={styles.thread} />
      <path d={LOOP} pathLength={100} className={styles.shine} />
    </svg>
  </div>
)
