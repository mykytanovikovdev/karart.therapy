import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

import styles from './Opening.module.scss'

interface OpeningProps {
  title: string
  lead: string
  picture: ReactNode
  /** What to do next: a button or a link. */
  children?: ReactNode
}

/** The first screen of an inner page: its words and picture stand on the thread. */
export const Opening = ({ title, lead, picture, children }: OpeningProps) => (
  <div className={styles.opening}>
    <div className={styles.columns}>
      <div className={styles.words}>
        <h1>{typograph(title)}</h1>
        <p className={styles.lead}>{typograph(lead)}</p>
        {children}
      </div>
      {picture && <div className={styles.picture}>{picture}</div>}
    </div>
  </div>
)
