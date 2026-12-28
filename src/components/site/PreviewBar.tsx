'use client'

import { usePathname } from 'next/navigation'

import { ui } from '@/content/ui.ru'

import styles from './PreviewBar.module.scss'

/** Reminds the editor that visitors do not see this. A plain link: Next.js would open it in advance. */
export const PreviewBar = () => (
  <aside className={styles.bar} aria-label={ui.preview.label}>
    <p>{ui.preview.notice}</p>
    <a href={`/api/preview/off?path=${encodeURIComponent(usePathname())}`}>{ui.preview.leave}</a>
  </aside>
)
