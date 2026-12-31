import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

import styles from './Question.module.scss'

interface QuestionProps {
  question: string
  /** The answer. */
  children: ReactNode
}

/** Several in a row make a list with lines between them. Works without scripts. */
export const Question = ({ question, children }: QuestionProps) => (
  <details className={styles.question}>
    <summary>{typograph(question)}</summary>
    <div className={styles.answer}>{children}</div>
  </details>
)
