'use client'

import { usePathname } from 'next/navigation'

import { preview } from '@/content/editing.ru'

import styles from './PreviewBar.module.scss'

/** Reminds the editor that visitors do not see this. A plain link: Next.js would open it in advance. */
export const PreviewBar = () => (
  <aside className={styles.bar} aria-label={preview.label}>
    <p>{preview.notice}</p>
    <a href={`/api/preview/off?path=${encodeURIComponent(usePathname())}`}>{preview.leave}</a>
  </aside>
)
