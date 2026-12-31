import type { CSSProperties } from 'react'

import { onTablet } from './media'
import type { Sheet } from './sheet'
import styles from './TornSheet.module.scss'

/**
 * Torn paper on the edge of a block. The styles draw its shape together with the block, and the picture, which comes
 * later, adds only the fibres and the shadow: see docs/images.md.
 */
export const TornSheet = ({ sheet: { phone, wide, large, tear, top } }: { sheet: Sheet }) => (
  <picture
    className={`${styles.sheet} ${tear}`}
    style={{ '--phone': `${top.phone}vw`, '--wide': `${top.wide}vw` } as CSSProperties}
  >
    <source
      media={onTablet}
      srcSet={`${wide.src} ${wide.width}w, ${large.src} ${large.width}w`}
      sizes="100vw"
      width={wide.width}
      height={wide.height}
    />
    <img src={phone.src} width={phone.width} height={phone.height} alt="" loading="lazy" />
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
