'use client'

import { useField, useFormFields } from '@payloadcms/ui'
import { useEffect, useMemo, type KeyboardEvent, type MouseEvent } from 'react'

import { ui } from '@/content/ui.ru'

import styles from './FocalPoint.module.scss'

const CENTER = 50
const STEP = 5
const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}

const toPercent = (value: number) => Math.round(Math.min(100, Math.max(0, value)))

/** The photo in the form: a file that was just chosen or the one that is already saved. */
function usePhoto() {
  const file = useFormFields(([fields]) => fields.file?.value)
  const savedUrl = useFormFields(([fields]) => fields.url?.value)

  const chosenUrl = useMemo(() => (file instanceof File ? URL.createObjectURL(file) : null), [file])
  useEffect(
    () => () => {
      if (chosenUrl) URL.revokeObjectURL(chosenUrl)
    },
    [chosenUrl],
  )

  return { isNew: chosenUrl !== null, url: chosenUrl ?? (savedUrl as string | undefined) }
}

/** Replaces the editor of Payload, which is hidden on phones and works only with a mouse. */
export function FocalPoint() {
  const { isNew, url } = usePhoto()
  const { value: x, setValue: setX } = useField<number>({ path: 'focalX' })
  const { value: y, setValue: setY } = useField<number>({ path: 'focalY' })

  useEffect(() => {
    if (!isNew) return
    setX(CENTER)
    setY(CENTER)
  }, [isNew, url, setX, setY])

  if (!url) return null

  const move = (nextX: number, nextY: number) => {
    setX(toPercent(nextX))
    setY(toPercent(nextY))
  }
  const onClick = ({ clientX, clientY, currentTarget, detail }: MouseEvent) => {
    // Enter and Space also click, but point nowhere.
    if (detail === 0) return
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    move(((clientX - left) / width) * 100, ((clientY - top) / height) * 100)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const shift = ARROWS[event.key]
    if (!shift) return
    event.preventDefault()
    move(x + shift[0], y + shift[1])
  }

  const objectPosition = `${x}% ${y}%`
  return (
    <div className={styles.field}>
      <p className={styles.label}>{ui.focalPoint.label}</p>
      <p className={styles.hint}>{ui.focalPoint.hint}</p>
      <div className={styles.photos}>
        <button
          type="button"
          className={styles.photo}
          aria-label={ui.focalPoint.position(x, y)}
          onClick={onClick}
          onKeyDown={onKeyDown}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a private preview of any size */}
          <img src={url} alt="" />
          <span className={styles.point} style={{ left: `${x}%`, top: `${y}%` }} />
        </button>
        <figure className={styles.crops}>
          <figcaption>{ui.focalPoint.crops}</figcaption>
          {[styles.tall, styles.wide].map((shape) => (
            // eslint-disable-next-line @next/next/no-img-element -- the same preview
            <img key={shape} className={shape} src={url} alt="" style={{ objectPosition }} />
          ))}
        </figure>
      </div>
    </div>
  )
}
