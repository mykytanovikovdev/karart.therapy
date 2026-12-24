import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

import styles from './Columns.module.scss'

interface ColumnsProps {
  title: string
  level?: 2 | 3
  children: ReactNode
}

/** A heading with its text below, on a wide screen beside it. */
export function Columns({ title, level = 2, children }: ColumnsProps) {
  const Heading = `h${level}` as const

  return (
    <div className={styles.columns}>
      <Heading>{typograph(title)}</Heading>
      <div className={styles.text}>{children}</div>
    </div>
  )
}
