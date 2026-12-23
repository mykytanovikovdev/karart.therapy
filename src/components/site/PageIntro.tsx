import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

import styles from './PageIntro.module.scss'

interface PageIntroProps {
  title: string
  lead: string
  children?: ReactNode
}

export const PageIntro = ({ title, lead, children }: PageIntroProps) => (
  <div className={styles.intro}>
    <h1>{typograph(title)}</h1>
    <p className={styles.lead}>{typograph(lead)}</p>
    {children}
  </div>
)
