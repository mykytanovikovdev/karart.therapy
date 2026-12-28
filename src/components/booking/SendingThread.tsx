'use client'

import { useEffect, useRef, useState } from 'react'

import { NeedleShape } from '@/components/site/NeedleShape'
import { ui } from '@/content/ui.ru'
import { typograph } from '@/lib/typograph'

import styles from './SendingThread.module.scss'
import type { Stage } from './use-sending'

const SEAM =
  'M3 40C30 40 36 16 62 16S92 46 118 46C150 46 160 12 136 12S128 46 166 46 200 18 226 18 256 36 286 32'

/** Nobody knows how long it will take: the thread slows down on the way and never stands still. */
const PACE = 5000
const LIMIT = 0.92
const FINISH = 450
const LONG_WAIT = 8000

/** Without motion the thread is as long as the stage. */
const STILL: Record<Stage, number> = { checking: 0.35, sending: 0.7, done: 1 }

interface SendingThreadProps {
  stage: Stage
  isTapNeeded: boolean
}

/** A seam grows while the request is on its way. */
export function SendingThread({ stage, isTapNeeded }: SendingThreadProps) {
  const block = useRef<HTMLDivElement>(null)
  const seam = useRef<SVGGElement>(null)
  const needle = useRef<SVGGElement>(null)
  const share = useRef(0)
  const [isLong, setIsLong] = useState(false)
  const isDone = stage === 'done'

  useEffect(() => {
    block.current?.scrollIntoView({ block: 'nearest' })
    const timer = setTimeout(() => {
      setIsLong(true)
    }, LONG_WAIT)
    return () => {
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    const lines = seam.current?.querySelectorAll('path')
    const [line] = lines ?? []
    if (!lines || !line) return

    const length = line.getTotalLength()
    const draw = () => {
      const end = length * share.current
      const { x, y } = line.getPointAtLength(end)
      const before = line.getPointAtLength(Math.max(0, end - 2))
      const after = line.getPointAtLength(Math.min(length, end + 2))
      const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI
      for (const { style } of lines) style.strokeDasharray = `${end} ${length}`
      needle.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      share.current = STILL[stage]
      draw()
      return
    }

    let last: number | undefined
    let frame = requestAnimationFrame(function move(now) {
      const passed = now - (last ?? now)
      last = now
      share.current = isDone
        ? Math.min(1, share.current + passed / FINISH)
        : share.current + (LIMIT - share.current) * (1 - Math.exp(-passed / PACE))
      draw()
      if (share.current < 1) frame = requestAnimationFrame(move)
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [stage, isDone])

  const { stages } = ui.booking
  const waiting = isLong ? stages.long : stages[stage]
  const text = isTapNeeded ? stages.tap : waiting

  return (
    <div ref={block} className={styles.block}>
      <svg viewBox="0 0 340 60" className={styles.canvas} aria-hidden>
        <path d={SEAM} className={styles.holes} />
        <g ref={seam}>
          <path d={SEAM} className={styles.thread} />
          <path d={SEAM} className={styles.shine} />
        </g>
        <g ref={needle}>
          <NeedleShape />
        </g>
      </svg>
      <p role="status">{typograph(isDone ? stages.done : text)}</p>
    </div>
  )
}
