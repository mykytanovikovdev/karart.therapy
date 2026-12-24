import type { ReactNode } from 'react'

import { edges } from '@/components/site/sheets'
import { TornEdge } from '@/components/site/TornSheet'

import styles from './Section.module.scss'

interface SectionProps {
  /** Without it the section goes on with the paper of the page. */
  paper?: 'cream' | 'afterCream'
  /** The footer lies on the last section and has to know its paper. */
  isLast?: boolean
  id?: string
  children: ReactNode
}

const papers = {
  cream: { edge: edges.creamStart, className: styles.cream },
  afterCream: { edge: edges.artTherapyStart, className: styles.afterCream },
}

export function Section({ paper, isLast, id, children }: SectionProps) {
  const { edge, className } = paper ? papers[paper] : {}

  return (
    <section
      id={id}
      className={className ? `${styles.section} ${className}` : styles.section}
      data-ends={isLast && paper === 'cream' ? 'cream' : undefined}
    >
      {edge && <TornEdge sheets={edge} />}
      <div className={styles.content}>{children}</div>
    </section>
  )
}
