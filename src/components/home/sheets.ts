import ctaCreamWide from '@/assets/paper/cta-cream-1920.webp'
import ctaCreamLarge from '@/assets/paper/cta-cream-3840.webp'
import ctaCreamPhone from '@/assets/paper/cta-cream-phone.webp'
import dirsLinenWide from '@/assets/paper/dirs-linen-1920.webp'
import dirsLinenLarge from '@/assets/paper/dirs-linen-3840.webp'
import dirsLinenPhone from '@/assets/paper/dirs-linen-phone.webp'
import dirsWhiteWide from '@/assets/paper/dirs-white-1920.webp'
import dirsWhiteLarge from '@/assets/paper/dirs-white-3840.webp'
import dirsWhitePhone from '@/assets/paper/dirs-white-phone.webp'
import heroCoffeeWide from '@/assets/paper/hero-coffee-1920.webp'
import heroCoffeeLarge from '@/assets/paper/hero-coffee-3840.webp'
import heroCoffeePhone from '@/assets/paper/hero-coffee-phone.webp'
import heroGreenWide from '@/assets/paper/hero-green-1920.webp'
import heroGreenLarge from '@/assets/paper/hero-green-3840.webp'
import heroGreenPhone from '@/assets/paper/hero-green-phone.webp'
import heroLinenWide from '@/assets/paper/hero-linen-1920.webp'
import heroLinenLarge from '@/assets/paper/hero-linen-3840.webp'
import heroLinenPhone from '@/assets/paper/hero-linen-phone.webp'
import heroWhiteWide from '@/assets/paper/hero-white-1920.webp'
import heroWhiteLarge from '@/assets/paper/hero-white-3840.webp'
import heroWhitePhone from '@/assets/paper/hero-white-phone.webp'
import startCoffeeWide from '@/assets/paper/start-coffee-1920.webp'
import startCoffeeLarge from '@/assets/paper/start-coffee-3840.webp'
import startCoffeePhone from '@/assets/paper/start-coffee-phone.webp'
import startOliveWide from '@/assets/paper/start-olive-1920.webp'
import startOliveLarge from '@/assets/paper/start-olive-3840.webp'
import startOlivePhone from '@/assets/paper/start-olive-phone.webp'
import startWhiteWide from '@/assets/paper/start-white-1920.webp'
import startWhiteLarge from '@/assets/paper/start-white-3840.webp'
import startWhitePhone from '@/assets/paper/start-white-phone.webp'
import { sheet } from '@/components/site/sheet'

import tears from './tears.module.scss'

/** Sheets that lie on each other, the lowest one first. */
export const homeEdges = {
  heroEnd: [
    sheet(tears.heroCoffee, heroCoffeePhone, heroCoffeeWide, heroCoffeeLarge, {
      phone: 34.574,
      wide: 9.661,
    }),
    sheet(tears.heroLinen, heroLinenPhone, heroLinenWide, heroLinenLarge, {
      phone: 10.31,
      wide: 2.318,
    }),
    sheet(tears.heroGreen, heroGreenPhone, heroGreenWide, heroGreenLarge, {
      phone: -10.698,
      wide: -9.375,
    }),
    sheet(tears.heroWhite, heroWhitePhone, heroWhiteWide, heroWhiteLarge, {
      phone: -13.876,
      wide: -10.469,
    }),
  ],
  artTherapyEnd: [
    sheet(tears.dirsLinen, dirsLinenPhone, dirsLinenWide, dirsLinenLarge, {
      phone: -16.279,
      wide: -5.599,
    }),
    sheet(tears.dirsWhite, dirsWhitePhone, dirsWhiteWide, dirsWhiteLarge, {
      phone: -19.457,
      wide: -6.641,
    }),
  ],
  stepsStart: [
    sheet(tears.startCoffee, startCoffeePhone, startCoffeeWide, startCoffeeLarge, {
      phone: 19.07,
      wide: 5.156,
    }),
    sheet(tears.startOlive, startOlivePhone, startOliveWide, startOliveLarge, {
      phone: 5.504,
      wide: 1.51,
    }),
    sheet(tears.startWhite, startWhitePhone, startWhiteWide, startWhiteLarge),
  ],
  closingStart: [
    sheet(tears.ctaCream, ctaCreamPhone, ctaCreamWide, ctaCreamLarge, {
      phone: -4.341,
      wide: -1.823,
    }),
  ],
}
