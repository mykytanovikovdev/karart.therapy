import type { StaticImageData } from 'next/image'

interface ScrapProps {
  image: StaticImageData
  /** Not on the first screen: it can wait. */
  isLazy?: boolean
  /** The largest one on the first screen: it goes before scripts. */
  isMain?: boolean
  className?: string
}

/** A piece of torn paper, part of a collage. */
export const Scrap = ({ image: { src, width, height }, isLazy, isMain, className }: ScrapProps) => (
  // eslint-disable-next-line @next/next/no-img-element -- prepared in the size it is shown in
  <img
    src={src}
    width={width}
    height={height}
    alt=""
    loading={isLazy ? 'lazy' : undefined}
    fetchPriority={isMain ? 'high' : 'low'}
    className={className}
  />
)
