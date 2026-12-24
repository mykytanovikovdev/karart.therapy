import type { StaticImageData } from 'next/image'
import type { CSSProperties } from 'react'

import styles from './TornSheet.module.scss'

interface Cut {
  /** From the top of the block to the top of the picture, in percent of the screen width. */
  top: number
  image: StaticImageData
}

export interface Sheet {
  phone: Cut
  /** The same tear at twice the size is for retina and 4K screens. */
  wide: Cut & { large: StaticImageData }
}

/** Torn paper on the top edge of a block. The picture loads only when the reader comes near. */
export const TornSheet = ({ sheet: { phone, wide } }: { sheet: Sheet }) => (
  <picture>
    <source
      media="(width >= 760px)"
      srcSet={`${wide.image.src} ${wide.image.width}w, ${wide.large.src} ${wide.large.width}w`}
      sizes="100vw"
      width={wide.image.width}
      height={wide.image.height}
    />
    <img
      className={styles.sheet}
      style={{ '--phone': `${phone.top}vw`, '--wide': `${wide.top}vw` } as CSSProperties}
      src={phone.image.src}
      width={phone.image.width}
      height={phone.image.height}
      alt=""
      loading="lazy"
    />
  </picture>
)
