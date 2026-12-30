import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

import styles from './PageIntro.module.scss'

interface PageIntroProps {
  title: string
  lead: string
  /** A smaller heading, where what follows should not be shouted down. */
  isQuiet?: boolean
  children?: ReactNode
}

export const PageIntro = ({ title, lead, isQuiet, children }: PageIntroProps) => (
  <div className={isQuiet ? `${styles.intro} ${styles.quiet}` : styles.intro}>
    <h1>{typograph(title)}</h1>
    <p className={styles.lead}>{typograph(lead)}</p>
    {children}
  </div>
)
