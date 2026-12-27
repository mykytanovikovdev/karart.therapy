import type { ReactNode } from 'react'

import styles from './OnThread.module.scss'

/**
 * A picture in a list, on its own piece of the thread. The list says how far the piece goes past
 * the sides of the cell: --before and --after. It also sets the width of the pictures, --picture, and
 * their common --shape when they stand in a row.
 */
export const OnThread = ({ children }: { children: ReactNode }) => (
  <div className={styles.cell}>
    <span className={styles.thread} />
    <div className={styles.picture}>{children}</div>
  </div>
)
