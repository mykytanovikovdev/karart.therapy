import Link from 'next/link'
import type { ReactNode } from 'react'

import styles from './ButtonLink.module.scss'

interface ButtonLinkProps {
  href: string
  compact?: boolean
  children: ReactNode
}

export const ButtonLink = ({ href, compact, children }: ButtonLinkProps) => (
  <Link href={href} className={compact ? `${styles.button} ${styles.compact}` : styles.button}>
    {children}
  </Link>
)
