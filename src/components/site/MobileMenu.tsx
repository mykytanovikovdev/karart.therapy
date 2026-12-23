'use client'

import { useRef, type MouseEvent, type ReactNode } from 'react'

import { ui } from '@/content/ui.ru'

import styles from './MobileMenu.module.scss'

const Icon = ({ path }: { path: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

/** A modal dialog keeps the focus inside, closes on Escape and returns the focus by itself. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const open = () => {
    dialog.current?.showModal()
    // Otherwise Safari outlines the first button, even after a tap.
    dialog.current?.focus()
  }
  const close = () => dialog.current?.close()
  const closeOnLink = ({ target }: MouseEvent) => {
    if ((target as Element).closest('a')) close()
  }

  return (
    <>
      <button type="button" className={styles.toggle} aria-haspopup="dialog" onClick={open}>
        {ui.menu.open}
        <Icon path="M4 8h16M4 16h16" />
      </button>
      <dialog ref={dialog} tabIndex={-1} className={styles.menu} aria-label={ui.menu.open}>
        <div className={styles.bar}>
          <button type="button" className={styles.toggle} onClick={close}>
            {ui.menu.close}
            <Icon path="M6 6l12 12M18 6L6 18" />
          </button>
        </div>
        <nav className={styles.links} aria-label={ui.menu.label} onClick={closeOnLink}>
          {children}
        </nav>
      </dialog>
    </>
  )
}
