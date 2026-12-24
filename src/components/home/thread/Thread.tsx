'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { smooth } from './curve'
import { MOTION } from './media'
import { Needle } from './Needle'
import { measure, route, type Line } from './route'
import styles from './Thread.module.scss'

const subscribe = (onChange: () => void) => {
  const query = matchMedia(MOTION)
  query.addEventListener('change', onChange)
  return () => {
    query.removeEventListener('change', onChange)
  }
}

/** The red thread through the whole page. Its way depends on where the text has landed on this screen. */
export function Thread() {
  const canvas = useRef<SVGSVGElement>(null)
  const [lines, setLines] = useState<Line[]>([])
  const isMoving = useSyncExternalStore(
    subscribe,
    () => matchMedia(MOTION).matches,
    () => false,
  )

  useEffect(() => {
    const page = canvas.current?.parentElement
    if (!page) return

    let isGone = false
    let stop: (() => void) | undefined

    const drawWhole = () => {
      // Reports the first size, too, and then every change: fonts, rotation, another width.
      const observer = new ResizeObserver(() => {
        const { upper, lower } = route(measure(page))
        setLines([...upper, ...lower])
      })
      observer.observe(page)
      stop = () => {
        observer.disconnect()
        setLines([])
      }
    }

    const giveUp = () => {
      if (isGone) return
      stop?.()
      page.dataset.motion = 'off'
      drawWhole()
    }

    if (isMoving) {
      import('./motion')
        .then(({ startMotion }) => {
          if (isGone) return
          // The reader has already got the list, see LostScripts.tsx.
          if (page.dataset.motion === 'off') {
            giveUp()
            return
          }
          stop = startMotion(page, giveUp)
          page.dataset.motion = 'on'
        })
        .catch(giveUp)
    } else {
      drawWhole()
    }

    return () => {
      isGone = true
      stop?.()
      delete page.dataset.motion
    }
  }, [isMoving])

  return (
    <svg ref={canvas} className={styles.thread} aria-hidden>
      {lines.map(({ points, isDashed }, index) => {
        const path = smooth(points)
        return (
          <g key={index} className={isDashed ? styles.dashed : undefined}>
            <path d={path} />
            <path d={path} className={styles.shine} />
          </g>
        )
      })}
      <Needle />
    </svg>
  )
}
