import Link from 'next/link'
import type { ReactNode } from 'react'

import styles from './ButtonLink.module.scss'

interface ButtonLinkProps {
  href: string
  isCompact?: boolean
  /** Not the main thing to do here. */
  isQuiet?: boolean
  children: ReactNode
}

export function ButtonLink({ href, isCompact, isQuiet, children }: ButtonLinkProps) {
  const classes = [styles.button, isCompact && styles.compact, isQuiet && styles.quiet]

  return (
    <Link href={href} className={classes.filter(Boolean).join(' ')}>
      {children}
    </Link>
  )
}
