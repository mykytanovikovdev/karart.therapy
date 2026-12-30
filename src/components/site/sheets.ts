import type { StaticImageData } from 'next/image'

import ctaCreamWide from '@/assets/paper/cta-cream-1920.webp'
import ctaCreamLarge from '@/assets/paper/cta-cream-3840.webp'
import ctaCreamPhone from '@/assets/paper/cta-cream-phone.webp'
import dirsLinenWide from '@/assets/paper/dirs-linen-1920.webp'
import dirsLinenLarge from '@/assets/paper/dirs-linen-3840.webp'
import dirsLinenPhone from '@/assets/paper/dirs-linen-phone.webp'
import dirsWhiteWide from '@/assets/paper/dirs-white-1920.webp'
import dirsWhiteLarge from '@/assets/paper/dirs-white-3840.webp'
import dirsWhitePhone from '@/assets/paper/dirs-white-phone.webp'
import footerCreamWide from '@/assets/paper/footer-cream-1920.webp'
import footerCreamLarge from '@/assets/paper/footer-cream-3840.webp'
import footerCreamPhone from '@/assets/paper/footer-cream-phone.webp'
import footerGreenWide from '@/assets/paper/footer-green-1920.webp'
import footerGreenLarge from '@/assets/paper/footer-green-3840.webp'
import footerGreenPhone from '@/assets/paper/footer-green-phone.webp'
import footerLatteWide from '@/assets/paper/footer-latte-1920.webp'
import footerLatteLarge from '@/assets/paper/footer-latte-3840.webp'
import footerLattePhone from '@/assets/paper/footer-latte-phone.webp'
import footerWhiteWide from '@/assets/paper/footer-white-1920.webp'
import footerWhiteLarge from '@/assets/paper/footer-white-3840.webp'
import footerWhitePhone from '@/assets/paper/footer-white-phone.webp'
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
import softWhiteWide from '@/assets/paper/soft-white-1920.webp'
import softWhiteLarge from '@/assets/paper/soft-white-3840.webp'
import softWhitePhone from '@/assets/paper/soft-white-phone.webp'
import startCoffeeWide from '@/assets/paper/start-coffee-1920.webp'
import startCoffeeLarge from '@/assets/paper/start-coffee-3840.webp'
import startCoffeePhone from '@/assets/paper/start-coffee-phone.webp'
import startOliveWide from '@/assets/paper/start-olive-1920.webp'
import startOliveLarge from '@/assets/paper/start-olive-3840.webp'
import startOlivePhone from '@/assets/paper/start-olive-phone.webp'
import startWhiteWide from '@/assets/paper/start-white-1920.webp'
import startWhiteLarge from '@/assets/paper/start-white-3840.webp'
import startWhitePhone from '@/assets/paper/start-white-phone.webp'
import whatCreamWide from '@/assets/paper/what-cream-1920.webp'
import whatCreamLarge from '@/assets/paper/what-cream-3840.webp'
import whatCreamPhone from '@/assets/paper/what-cream-phone.webp'
import whatOliveWide from '@/assets/paper/what-olive-1920.webp'
import whatOliveLarge from '@/assets/paper/what-olive-3840.webp'
import whatOlivePhone from '@/assets/paper/what-olive-phone.webp'

import tears from './tears.module.scss'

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

/** Sheets that lie on each other, the lowest one first. */
export const edges = {
  heroEnd: [
    {
      phone: heroCoffeePhone,
      wide: heroCoffeeWide,
      large: heroCoffeeLarge,
      tear: tears.heroCoffee,
      top: { phone: 34.574, wide: 9.661 },
    },
    {
      phone: heroLinenPhone,
      wide: heroLinenWide,
      large: heroLinenLarge,
      tear: tears.heroLinen,
      top: { phone: 10.31, wide: 2.318 },
    },
    {
      phone: heroGreenPhone,
      wide: heroGreenWide,
      large: heroGreenLarge,
      tear: tears.heroGreen,
      top: { phone: -10.698, wide: -9.375 },
    },
    {
      phone: heroWhitePhone,
      wide: heroWhiteWide,
      large: heroWhiteLarge,
      tear: tears.heroWhite,
      top: { phone: -13.876, wide: -10.469 },
    },
  ],
  artTherapyStart: [
    {
      phone: whatOlivePhone,
      wide: whatOliveWide,
      large: whatOliveLarge,
      tear: tears.whatOlive,
      top: { phone: -0.078, wide: 0 },
    },
    {
      phone: whatCreamPhone,
      wide: whatCreamWide,
      large: whatCreamLarge,
      tear: tears.whatCream,
      top: { phone: -4.341, wide: -1.458 },
    },
  ],
  artTherapyEnd: [
    {
      phone: dirsLinenPhone,
      wide: dirsLinenWide,
      large: dirsLinenLarge,
      tear: tears.dirsLinen,
      top: { phone: -16.279, wide: -5.599 },
    },
    {
      phone: dirsWhitePhone,
      wide: dirsWhiteWide,
      large: dirsWhiteLarge,
      tear: tears.dirsWhite,
      top: { phone: -19.457, wide: -6.641 },
    },
  ],
  stepsStart: [
    {
      phone: startCoffeePhone,
      wide: startCoffeeWide,
      large: startCoffeeLarge,
      tear: tears.startCoffee,
      top: { phone: 19.07, wide: 5.156 },
    },
    {
      phone: startOlivePhone,
      wide: startOliveWide,
      large: startOliveLarge,
      tear: tears.startOlive,
      top: { phone: 5.504, wide: 1.51 },
    },
    {
      phone: startWhitePhone,
      wide: startWhiteWide,
      large: startWhiteLarge,
      tear: tears.startWhite,
      top: { phone: -4.341, wide: -1.458 },
    },
  ],
  closingStart: [
    {
      phone: ctaCreamPhone,
      wide: ctaCreamWide,
      large: ctaCreamLarge,
      tear: tears.ctaCream,
      top: { phone: -4.341, wide: -1.823 },
    },
  ],
  creamStart: [
    {
      phone: softWhitePhone,
      wide: softWhiteWide,
      large: softWhiteLarge,
      tear: tears.softWhite,
      top: { phone: -4.341, wide: -1.458 },
    },
  ],
} satisfies Record<string, Sheet[]>

/** The upper sheet goes on with the background of the last section. */
export const footerSheets = {
  green: {
    phone: footerGreenPhone,
    wide: footerGreenWide,
    large: footerGreenLarge,
    tear: tears.footerGreen,
    top: { phone: 0.31, wide: 0.365 },
  },
  white: {
    phone: footerWhitePhone,
    wide: footerWhiteWide,
    large: footerWhiteLarge,
    tear: tears.footerWhite,
    top: { phone: -4.341, wide: -1.458 },
  },
  cream: {
    phone: footerCreamPhone,
    wide: footerCreamWide,
    large: footerCreamLarge,
    tear: tears.footerCream,
    top: { phone: -4.341, wide: -1.458 },
  },
  latte: {
    phone: footerLattePhone,
    wide: footerLatteWide,
    large: footerLatteLarge,
    tear: tears.footerLatte,
    top: { phone: -4.341, wide: -1.458 },
  },
} satisfies Record<string, Sheet>
