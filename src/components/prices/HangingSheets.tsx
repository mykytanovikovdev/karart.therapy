import type { ReactNode } from 'react'
import { preload } from 'react-dom'

import largeTile from '@/assets/paper/tile-light.webp'
import phoneTile from '@/assets/paper/tile-light-phone.webp'
import narrowShape from '@/assets/paper/upright-1-mask.webp'
import wideShape from '@/assets/paper/wide-1-mask.webp'
import { ui } from '@/content/ui.ru'
import { formatPrice } from '@/lib/first-meeting'
import { typograph } from '@/lib/typograph'
import type { Service } from '@/payload-types'

import styles from './HangingSheets.module.scss'

/** As wide as the column and far past both edges of the widest screen. */
const ROPE =
  'M-2000 8C-1400 2-800 10-200 6-60 5 120 20 278 20S420 9 500 9 620 20 722 20 1060 5 1200 6C1800 10 2400 2 3000 8'

/** A bow and a loose end, which is longer than any sheet needs. */
const TIE =
  'M13 18C7 5 0 8 1 14s8 6 12 4c4 2 11 2 12-4S19 5 13 18Zm0 0c-1 5-4 9-7 11m7-11c1 5 4 9 7 11M13 18C12 34 14 48 13 66S12 100 13 140'

const Thread = ({ path }: { path: string }) =>
  [styles.thread, styles.shine].map((className) => (
    <path key={className} d={path} className={className} />
  ))

const Tie = () => (
  <svg viewBox="0 0 26 84" preserveAspectRatio="xMidYMin" className={styles.tie} aria-hidden>
    <Thread path={TIE} />
  </svg>
)

/** The first sheet is on the first screen, and the browser would learn about its paper only from the styles. */
const FIRST_SHEET = [
  [narrowShape, '(width < 480px)'],
  [wideShape, '(width >= 480px)'],
  [phoneTile, '(width < 760px)'],
  [largeTile, '(width >= 760px)'],
] as const

interface SheetProps {
  title: string
  services: Service[]
  /** Where to go from here. */
  children: ReactNode
}

export const Sheet = ({ title, services, children }: SheetProps) => (
  <section className={styles.sheet}>
    <div className={styles.paper} />
    <Tie />
    <Tie />
    <h2>{typograph(title)}</h2>
    <ul role="list">
      {services.map((service) => (
        <li key={service.id}>
          <h3>{typograph(service.title)}</h3>
          <p className={styles.price}>{typograph(formatPrice(service))}</p>
          <div className={styles.facts}>
            <p>{typograph(`${service.duration}, ${ui.services.format[service.format]}`)}</p>
            {service.summary && <p>{typograph(service.summary)}</p>}
          </div>
        </li>
      ))}
    </ul>
    {children}
  </section>
)

/** Sheets of paper on the red thread, the way drawings dry in a studio. */
export function HangingSheets({ children }: { children: ReactNode }) {
  for (const [{ src }, media] of FIRST_SHEET) {
    preload(src, { as: 'image', media, fetchPriority: 'high' })
  }
  return (
    <div className={styles.studio}>
      <div className={styles.sheets}>
        <svg viewBox="0 0 1000 28" preserveAspectRatio="none" className={styles.rope} aria-hidden>
          <Thread path={ROPE} />
        </svg>
        {children}
      </div>
    </div>
  )
}
