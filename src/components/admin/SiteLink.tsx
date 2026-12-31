'use client'

import { usePathname } from 'next/navigation'

import { editing } from '@/content/editing.ru'
import { siteLink } from '@/lib/admin/links'

import styles from './SiteLink.module.scss'

/** Leaves the admin panel for the page that is being edited. */
export const SiteLink = () => (
  <a href={siteLink(usePathname())} className={styles.link}>
    {editing.site}
  </a>
)
