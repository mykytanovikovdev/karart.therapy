import type { ReactNode } from 'react'

import type { Sheet } from '@/components/site/sheet'
import { TornEdge } from '@/components/site/TornSheet'

import styles from './Section.module.scss'
import { edges } from './sheets'

interface SectionProps {
  /** Without it the section goes on with the paper of the page. */
  paper?: 'cream' | 'afterCream'
  /** Instead of the usual torn edge of this paper. */
  edge?: Sheet[]
  /** The footer lies on the last section and has to know its paper. */
  isLast?: boolean
  id?: string
  children: ReactNode
}

const papers = {
  cream: { edge: edges.creamStart, className: styles.cream },
  afterCream: { edge: edges.artTherapyStart, className: styles.afterCream },
}

export function Section({ paper, edge, isLast, id, children }: SectionProps) {
  const { edge: usualEdge, className } = paper ? papers[paper] : {}
  const sheets = edge ?? usualEdge

  return (
    <section
      id={id}
      className={className ? `${styles.section} ${className}` : styles.section}
      data-ends={isLast && paper === 'cream' ? 'cream' : undefined}
    >
      {sheets && <TornEdge sheets={sheets} />}
      <div className={styles.content}>{children}</div>
    </section>
  )
}
