import type { StaticImageData } from 'next/image'

interface ScrapProps {
  image: StaticImageData
  /** Not on the first screen: it can wait. */
  isLazy?: boolean
  className?: string
}

/** A piece of torn paper, part of a collage. */
export const Scrap = ({ image: { src, width, height }, isLazy, className }: ScrapProps) => (
  // eslint-disable-next-line @next/next/no-img-element -- prepared in the size it is shown in
  <img
    src={src}
    width={width}
    height={height}
    alt=""
    loading={isLazy ? 'lazy' : undefined}
    className={className}
  />
)
