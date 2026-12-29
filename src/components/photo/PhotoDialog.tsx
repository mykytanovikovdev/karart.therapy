'use client'

import Image from 'next/image'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'

import { ui } from '@/content/ui.ru'
import { photoUrl, type ViewedPhoto } from '@/lib/photo'
import { typograph } from '@/lib/typograph'

import styles from './PhotoDialog.module.scss'

/** The page most likely has this size already: it is seen until the large one arrives. */
const SMALL = 640

interface PhotoDialogProps {
  photos: ViewedPhoto[]
  first: number
  onClose: () => void
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d={path} />
  </svg>
)

/** Photos lie in a row that is scrolled sideways, so a finger leafs through them without a script. */
export function PhotoDialog({ photos, first, onClose }: PhotoDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const row = useRef<HTMLUListElement>(null)
  const [current, setCurrent] = useState(first)
  const [isEnlarged, setIsEnlarged] = useState(false)

  useLayoutEffect(() => {
    dialog.current?.showModal()
    // Otherwise Safari outlines the first button, even after a tap.
    dialog.current?.focus()
    row.current?.scrollTo({ left: first * row.current.clientWidth, behavior: 'instant' })
  }, [first])

  useEffect(() => {
    const view = window.visualViewport
    const measure = () => {
      setIsEnlarged(Number(view?.scale) > 1.01)
    }
    view?.addEventListener('resize', measure)
    return () => view?.removeEventListener('resize', measure)
  }, [])

  const close = () => dialog.current?.close()
  const show = (index: number) => {
    if (photos[index]) row.current?.scrollTo({ left: index * row.current.clientWidth })
  }
  const leaf = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    show(current + step)
  }
  const closeBeside = ({ target }: MouseEvent) => {
    if (!(target as Element).closest('img')) close()
  }

  const caption = photos[current]?.caption
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={ui.photo.viewer}
      className={styles.dialog}
      onClose={onClose}
      onKeyDown={leaf}
    >
      <ul
        ref={row}
        role="list"
        className={styles.row}
        data-enlarged={isEnlarged || undefined}
        onClick={closeBeside}
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
          setCurrent(Math.round(scrollLeft / clientWidth))
        }}
      >
        {photos.map(({ filename, alt, width, height }, index) => (
          <li key={index}>
            <Image
              src={filename}
              alt={alt}
              width={width}
              height={height}
              sizes="100vw"
              style={
                {
                  '--ratio': width / height,
                  backgroundImage: `url("${photoUrl(filename, SMALL)}")`,
                } as CSSProperties
              }
            />
          </li>
        ))}
      </ul>
      <div className={styles.bar}>
        {caption && <p>{typograph(caption)}</p>}
        {photos.length > 1 && (
          <div className={styles.pages}>
            <button
              type="button"
              aria-label={ui.photo.previous}
              aria-disabled={current === 0}
              onClick={() => {
                show(current - 1)
              }}
            >
              <Icon path="M15 5l-7 7 7 7" />
            </button>
            <span aria-live="polite">{ui.photo.count(current + 1, photos.length)}</span>
            <button
              type="button"
              aria-label={ui.photo.next}
              aria-disabled={current === photos.length - 1}
              onClick={() => {
                show(current + 1)
              }}
            >
              <Icon path="M9 5l7 7-7 7" />
            </button>
          </div>
        )}
      </div>
      <button type="button" aria-label={ui.photo.close} className={styles.close} onClick={close}>
        <Icon path="M6 6l12 12M18 6L6 18" />
      </button>
    </dialog>
  )
}
