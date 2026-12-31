'use client'

import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'

import { editing } from '@/content/editing.ru'
import { editLinks } from '@/lib/admin/links'
import { isEditorHere } from '@/lib/admin/editor-mark'

import styles from './EditMenu.module.scss'

const MENU_ID = 'edit-menu'
const neverChanges = () => () => undefined

/** Leads an editor from a page of the site to its texts in the admin panel, see docs/preview.md. */
export function EditMenu() {
  const isEditor = useSyncExternalStore(neverChanges, isEditorHere, () => false)
  const links = editLinks(usePathname())
  const [first, ...others] = links
  if (!isEditor || !first) return null

  if (others.length === 0) {
    return (
      <a className={styles.button} href={first.href}>
        {editing.edit}
      </a>
    )
  }
  return (
    <>
      <button type="button" className={styles.button} popoverTarget={MENU_ID}>
        {editing.edit}
      </button>
      <ul id={MENU_ID} popover="auto" role="list" className={styles.menu}>
        {links.map(({ href, label }) => (
          <li key={href}>
            <a href={href}>{label}</a>
          </li>
        ))}
      </ul>
    </>
  )
}
