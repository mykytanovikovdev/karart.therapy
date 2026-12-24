import Link from 'next/link'

import { typograph } from '@/lib/typograph'

import styles from './TextLink.module.scss'

export const TextLink = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className={styles.link}>
    {typograph(children)}
  </Link>
)
