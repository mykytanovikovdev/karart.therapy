'use client'

import { useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'

import { viewer } from '@/content/photo.ru'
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
  /** While the photos are open: the pictures of them that the page has already. */
  const [previews, setPreviews] = useState<string[]>()
  const photo = photos[index]
  if (!photo) return null

  const open = (event: MouseEvent<HTMLElement>) => {
    // A new tab, if that is what the person has asked for.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    const place = event.currentTarget.closest('[data-photos]') ?? event.currentTarget.parentElement
    const seen = place?.querySelectorAll<HTMLImageElement>('img[srcset]') ?? []
    setPreviews(Array.from(seen, ({ complete, currentSrc }) => (complete ? currentSrc : '')))
  }

  return (
    <>
      <a
        href={photoUrl(photo.filename, Math.max(...PHOTO_WIDTHS))}
        aria-label={viewer.open(photo.alt)}
        aria-haspopup="dialog"
        className={styles.link}
        onClick={open}
      />
      {previews &&
        createPortal(
          <PhotoDialog
            photos={photos}
            first={index}
            previews={previews}
            onClose={() => {
              setPreviews(undefined)
            }}
          />,
          document.body,
        )}
    </>
  )
}
