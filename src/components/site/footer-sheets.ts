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

import tears from './footer-tears.module.scss'
import { sheet } from './sheet'

/** The upper sheet goes on with the background of the last section. */
export const footerSheets = {
  green: sheet(tears.footerGreen, footerGreenPhone, footerGreenWide, footerGreenLarge, {
    phone: 0.31,
    wide: 0.365,
  }),
  white: sheet(tears.footerWhite, footerWhitePhone, footerWhiteWide, footerWhiteLarge),
  cream: sheet(tears.footerCream, footerCreamPhone, footerCreamWide, footerCreamLarge),
  latte: sheet(tears.footerLatte, footerLattePhone, footerLatteWide, footerLatteLarge),
}
