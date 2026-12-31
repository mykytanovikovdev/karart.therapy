import { onTablet } from '@/components/site/media'
import type { Media } from '@/payload-types'

/** The widest gallery: the column of the article and what sticks out of it. */
const WIDTH = 840

const UPRIGHT = 4 / 5
const LYING = 4 / 3

/** Three in a row, unless one would be left alone. */
export const columnsOf = (count: number): number => (count % 3 ? 2 : 3)

/**
 * For the attribute of <img>. A photo fills its place and is cut, so a wide one has to be loaded wider than the place.
 * On a phone there are two in a row, and the last odd one takes the whole row: see Article.module.scss.
 */
export function gallerySizes(
  { width, height }: Pick<Media, 'width' | 'height'>,
  index: number,
  count: number,
): string {
  const shape = width && height ? width / height : UPRIGHT
  const cover = (place: number) => Math.max(1, shape / place)
  const isWholeRow = count % 2 === 1 && index === count - 1

  const wide = Math.round((WIDTH / columnsOf(count)) * cover(UPRIGHT))
  const phone = Math.round(isWholeRow ? 100 * cover(LYING) : 50 * cover(UPRIGHT))
  return `${onTablet} ${wide}px, ${phone}vw`
}
