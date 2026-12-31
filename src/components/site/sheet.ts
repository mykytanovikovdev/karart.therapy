import type { StaticImageData } from 'next/image'

export interface Sheet {
  phone: StaticImageData
  wide: StaticImageData
  /** The same tear at twice the size, for retina and 4K screens. */
  large: StaticImageData
  /** The class with the shape and the color of the paper, which are there before the picture. */
  tear: string | undefined
  /** From the edge of the block to the top of the picture, in percent of the screen width. */
  top: { phone: number; wide: number }
}

/** Most of the upper sheets are torn along lines of the same height. */
const USUAL_TOP = { phone: -4.341, wide: -1.458 }

export const sheet = (
  tear: string | undefined,
  phone: StaticImageData,
  wide: StaticImageData,
  large: StaticImageData,
  top = USUAL_TOP,
): Sheet => ({ tear, phone, wide, large, top })
