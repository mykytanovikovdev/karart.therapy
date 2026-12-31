import type { ReactNode } from 'react'

import { booking } from '@/content/booking.ru'
import { typograph } from '@/lib/typograph'

import styles from './Field.module.scss'

/** Connects an input with its hint and its mistake for screen readers. */
export const described = (name: string, mistake?: string, hasHint = false) => ({
  id: name,
  name,
  'aria-invalid': mistake !== undefined,
  'aria-describedby':
    [mistake && `${name}-mistake`, hasHint && `${name}-hint`].filter(Boolean).join(' ') ||
    undefined,
})

export const Mistake = ({ name, children }: { name: string; children?: string }) =>
  children && (
    <p id={`${name}-mistake`} className={styles.mistake}>
      {typograph(children)}
    </p>
  )

interface FieldProps {
  name: string
  label: string
  isOptional?: boolean
  hint?: string
  mistake?: string
  children: ReactNode
}

export const Field = ({ name, label, isOptional, hint, mistake, children }: FieldProps) => (
  <div className={styles.field}>
    <label htmlFor={name} className={styles.label}>
      {label} {isOptional && <span className={styles.optional}>{booking.optional}</span>}
    </label>
    {children}
    <Mistake name={name}>{mistake}</Mistake>
    {hint && (
      <p id={`${name}-hint`} className={styles.hint}>
        {typograph(hint)}
      </p>
    )}
  </div>
)
