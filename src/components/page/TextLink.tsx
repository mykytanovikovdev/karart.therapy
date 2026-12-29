import Link from 'next/link'

import { typograph } from '@/lib/typograph'

import styles from './TextLink.module.scss'

interface TextLinkProps {
  href: string
  /** For a screen reader, when the same words lead to different pages. */
  label?: string
  children: string
}

export const TextLink = ({ href, label, children }: TextLinkProps) => (
  <Link href={href} aria-label={label} className={styles.link}>
    {typograph(children)}
  </Link>
)
