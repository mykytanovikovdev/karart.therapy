import softWhiteWide from '@/assets/paper/soft-white-1920.webp'
import softWhiteLarge from '@/assets/paper/soft-white-3840.webp'
import softWhitePhone from '@/assets/paper/soft-white-phone.webp'
import whatCreamWide from '@/assets/paper/what-cream-1920.webp'
import whatCreamLarge from '@/assets/paper/what-cream-3840.webp'
import whatCreamPhone from '@/assets/paper/what-cream-phone.webp'
import whatOliveWide from '@/assets/paper/what-olive-1920.webp'
import whatOliveLarge from '@/assets/paper/what-olive-3840.webp'
import whatOlivePhone from '@/assets/paper/what-olive-phone.webp'
import { sheet } from '@/components/site/sheet'

import tears from './tears.module.scss'

/** Sheets that lie on each other, the lowest one first. */
export const edges = {
  artTherapyStart: [
    sheet(tears.whatOlive, whatOlivePhone, whatOliveWide, whatOliveLarge, {
      phone: -0.078,
      wide: 0,
    }),
    sheet(tears.whatCream, whatCreamPhone, whatCreamWide, whatCreamLarge),
  ],
  creamStart: [sheet(tears.softWhite, softWhitePhone, softWhiteWide, softWhiteLarge)],
}
