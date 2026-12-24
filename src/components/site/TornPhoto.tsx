import type { StaticImageData } from 'next/image'
import type { CSSProperties } from 'react'

import upright1Frame from '@/assets/paper/upright-1-frame.webp'
import upright1Mask from '@/assets/paper/upright-1-mask.webp'
import upright2Frame from '@/assets/paper/upright-2-frame.webp'
import upright2Mask from '@/assets/paper/upright-2-mask.webp'
import type { Media } from '@/payload-types'

import { Photo } from './Photo'
import styles from './TornPhoto.module.scss'

/** The mask cuts the photo, the frame over it has the torn rim and the shadow around. */
const tears = {
  'upright-1': { mask: upright1Mask, frame: upright1Frame },
  'upright-2': { mask: upright2Mask, frame: upright2Frame },
} satisfies Record<string, Record<'mask' | 'frame', StaticImageData>>

interface TornPhotoProps {
  photo: Media
  tear: keyof typeof tears
  sizes: string
  className?: string
}

export function TornPhoto({ photo, tear, sizes, className = '' }: TornPhotoProps) {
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
        <Photo photo={photo} sizes={sizes} isCropped />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- prepared in the size it is shown in */}
      <img src={frame.src} width={frame.width} height={frame.height} alt="" loading="lazy" />
    </div>
  )
}
