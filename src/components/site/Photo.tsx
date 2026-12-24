import Image from 'next/image'

import type { Media } from '@/payload-types'

interface PhotoProps {
  photo: Media
  /** How wide it is on the screen, as in the attribute of <img>. */
  sizes: string
  /** The main picture of the first screen: it loads before the rest. */
  isFirst?: boolean
  /** Cuts the photo to the size of the block around its focal point. */
  isCropped?: boolean
  className?: string
}

export function Photo({ photo, sizes, isFirst, isCropped, className }: PhotoProps) {
  const { filename, alt, width, height, focalX, focalY } = photo
  if (!filename || !width || !height) return null

  return (
    <Image
      src={filename}
      alt={alt}
      sizes={sizes}
      preload={isFirst}
      className={className}
      {...(isCropped
        ? {
            fill: true,
            style: { objectFit: 'cover', objectPosition: `${focalX ?? 50}% ${focalY ?? 50}%` },
          }
        : { width, height })}
    />
  )
}
