import type { CSSProperties } from 'react'

import type { Sheet } from './sheets'
import styles from './TornSheet.module.scss'

/** Torn paper on the edge of a block. The picture loads only when the reader comes near. */
export const TornSheet = ({ sheet: { phone, wide, large, top } }: { sheet: Sheet }) => (
  <picture>
    <source
      media="(width >= 760px)"
      srcSet={`${wide.src} ${wide.width}w, ${large.src} ${large.width}w`}
      sizes="100vw"
      width={wide.width}
      height={wide.height}
    />
    <img
      className={styles.sheet}
      style={{ '--phone': `${top.phone}vw`, '--wide': `${top.wide}vw` } as CSSProperties}
      src={phone.src}
      width={phone.width}
      height={phone.height}
      alt=""
      loading="lazy"
    />
  </picture>
)

interface TornEdgeProps {
  sheets: Sheet[]
  /** At the end of a section the sheets lie on the next one. */
  at?: 'start' | 'end'
}

export const TornEdge = ({ sheets, at = 'start' }: TornEdgeProps) => (
  <div className={at === 'end' ? `${styles.edge} ${styles.end}` : styles.edge}>
    {sheets.map((sheet) => (
      <TornSheet key={sheet.phone.src} sheet={sheet} />
    ))}
  </div>
)
