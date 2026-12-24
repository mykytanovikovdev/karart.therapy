'use client'

import { useEffect, useRef, useState } from 'react'

import { route, type Line } from './route'
import styles from './Thread.module.scss'

/** The red thread through the whole page. Its way depends on where the text has landed on this screen. */
export function Thread() {
  const canvas = useRef<SVGSVGElement>(null)
  const [lines, setLines] = useState<Line[]>([])

  useEffect(() => {
    const page = canvas.current?.parentElement
    if (!page) return

    // Reports the first size, too, and then every change: fonts, rotation, another width.
    const observer = new ResizeObserver(() => {
      setLines(route(page))
    })
    observer.observe(page)
    return () => {
      observer.disconnect()
    }
  }, [])

  return (
    <svg ref={canvas} className={styles.thread} aria-hidden>
      {lines.map(({ path, isDashed }, index) => (
        <g key={index} className={isDashed ? styles.dashed : undefined}>
          <path d={path} />
          <path d={path} className={styles.shine} />
        </g>
      ))}
    </svg>
  )
}
