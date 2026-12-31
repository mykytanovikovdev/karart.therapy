import type { StaticImageData } from 'next/image'
import type { CSSProperties } from 'react'

import tallFrame from '@/assets/paper/tall-frame.webp'
import tallMask from '@/assets/paper/tall-mask.webp'
import upright1Frame from '@/assets/paper/upright-1-frame.webp'
import upright1Mask from '@/assets/paper/upright-1-mask.webp'
import upright2Frame from '@/assets/paper/upright-2-frame.webp'
import upright2Mask from '@/assets/paper/upright-2-mask.webp'
import wide1Frame from '@/assets/paper/wide-1-frame.webp'
import wide1Mask from '@/assets/paper/wide-1-mask.webp'
import wide2Frame from '@/assets/paper/wide-2-frame.webp'
import wide2Mask from '@/assets/paper/wide-2-mask.webp'
import type { Media } from '@/payload-types'

import { Photo } from './Photo'
import styles from './TornPhoto.module.scss'

/** The mask cuts the photo, the frame over it has the torn rim and the shadow around. */
const tears = {
  tall: { mask: tallMask, frame: tallFrame },
  'upright-1': { mask: upright1Mask, frame: upright1Frame },
  'upright-2': { mask: upright2Mask, frame: upright2Frame },
  'wide-1': { mask: wide1Mask, frame: wide1Frame },
  'wide-2': { mask: wide2Mask, frame: wide2Frame },
} satisfies Record<string, Record<'mask' | 'frame', StaticImageData>>

export type Tear = keyof typeof tears

interface TornPhotoProps {
  photo: Media
  tear: Tear
  sizes: string
  isFirst?: boolean
  className?: string
}

export function TornPhoto({ photo, tear, sizes, isFirst, className = '' }: TornPhotoProps) {
  const { mask, frame } = tears[tear]
  const style = {
    '--mask': `url(${mask.src})`,
    '--margin-x': `${(50 * (frame.width - mask.width)) / frame.width}%`,
    '--margin-y': `${(50 * (frame.height - mask.height)) / frame.height}%`,
    aspectRatio: `${frame.width} / ${frame.height}`,
  } as CSSProperties

  return (
    <div className={`${styles.torn} ${className}`} style={style}>
      <div className={styles.photo}>
        <Photo photo={photo} sizes={sizes} isFirst={isFirst} isCropped />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- prepared in the size it is shown in */}
      <img
        src={frame.src}
        width={frame.width}
        height={frame.height}
        alt=""
        loading={isFirst ? 'eager' : 'lazy'}
      />
    </div>
  )
}
