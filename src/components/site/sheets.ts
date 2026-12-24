import greenLarge from '@/assets/paper/footer-green-3840.webp'
import greenWide from '@/assets/paper/footer-green-1920.webp'
import greenPhone from '@/assets/paper/footer-green-phone.webp'
import whiteLarge from '@/assets/paper/footer-white-3840.webp'
import whiteWide from '@/assets/paper/footer-white-1920.webp'
import whitePhone from '@/assets/paper/footer-white-phone.webp'

import type { Sheet } from './TornSheet'

/** The lower sheet goes first. */
export const footerSheets: Sheet[] = [
  {
    phone: { top: 0.31, image: greenPhone },
    wide: { top: 0.365, image: greenWide, large: greenLarge },
  },
  {
    phone: { top: -4.341, image: whitePhone },
    wide: { top: -1.458, image: whiteWide, large: whiteLarge },
  },
]
