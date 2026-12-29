'use client'

import { useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'

import { ui } from '@/content/ui.ru'
import { PHOTO_WIDTHS, photoUrl, type ViewedPhoto } from '@/lib/photo'

import { PhotoDialog } from './PhotoDialog'
import styles from './PhotoLink.module.scss'

interface PhotoLinkProps {
  /** All that can be leafed through from here. */
  photos: ViewedPhoto[]
  index?: number
}

/** Lies over a photo and shows it whole. Without scripts it is a plain link to the picture. */
export function PhotoLink({ photos, index = 0 }: PhotoLinkProps) {
  const [isOpen, setIsOpen] = useState(false)
  const photo = photos[index]
  if (!photo) return null

  const open = (event: MouseEvent) => {
    // A new tab, if that is what the person has asked for.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    setIsOpen(true)
  }

  return (
    <>
      <a
        href={photoUrl(photo.filename, Math.max(...PHOTO_WIDTHS))}
        aria-label={ui.photo.open(photo.alt)}
        aria-haspopup="dialog"
        className={styles.link}
        onClick={open}
      />
      {isOpen &&
        createPortal(
          <PhotoDialog
            photos={photos}
            first={index}
            onClose={() => {
              setIsOpen(false)
            }}
          />,
          document.body,
        )}
    </>
  )
}
