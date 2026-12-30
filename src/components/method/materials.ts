import type { StaticImageData } from 'next/image'

import paintEndWide from '@/assets/paper/paint-end-1920.webp'
import paintEndLarge from '@/assets/paper/paint-end-3840.webp'
import paintEndPhone from '@/assets/paper/paint-end-phone.webp'
import paintStartWide from '@/assets/paper/paint-start-1920.webp'
import paintStartLarge from '@/assets/paper/paint-start-3840.webp'
import paintStartPhone from '@/assets/paper/paint-start-phone.webp'
import paintScrap from '@/assets/paper/scrap-paint.webp'
import photoEndWide from '@/assets/paper/photo-end-1920.webp'
import photoEndLarge from '@/assets/paper/photo-end-3840.webp'
import photoEndPhone from '@/assets/paper/photo-end-phone.webp'
import photoStartWide from '@/assets/paper/photo-start-1920.webp'
import photoStartLarge from '@/assets/paper/photo-start-3840.webp'
import photoStartPhone from '@/assets/paper/photo-start-phone.webp'
import photoScrap from '@/assets/paper/scrap-photo.webp'
import clayEndWide from '@/assets/paper/clay-end-1920.webp'
import clayEndLarge from '@/assets/paper/clay-end-3840.webp'
import clayEndPhone from '@/assets/paper/clay-end-phone.webp'
import clayStartWide from '@/assets/paper/clay-start-1920.webp'
import clayStartLarge from '@/assets/paper/clay-start-3840.webp'
import clayStartPhone from '@/assets/paper/clay-start-phone.webp'
import clayScrap from '@/assets/paper/scrap-clay.webp'
import sandEndWide from '@/assets/paper/sand-end-1920.webp'
import sandEndLarge from '@/assets/paper/sand-end-3840.webp'
import sandEndPhone from '@/assets/paper/sand-end-phone.webp'
import sandStartWide from '@/assets/paper/sand-start-1920.webp'
import sandStartLarge from '@/assets/paper/sand-start-3840.webp'
import sandStartPhone from '@/assets/paper/sand-start-phone.webp'
import sandScrap from '@/assets/paper/scrap-sand.webp'
import cardsEndWide from '@/assets/paper/cards-end-1920.webp'
import cardsEndLarge from '@/assets/paper/cards-end-3840.webp'
import cardsEndPhone from '@/assets/paper/cards-end-phone.webp'
import cardsStartWide from '@/assets/paper/cards-start-1920.webp'
import cardsStartLarge from '@/assets/paper/cards-start-3840.webp'
import cardsStartPhone from '@/assets/paper/cards-start-phone.webp'
import cardsScrap from '@/assets/paper/scrap-cards.webp'
import clothEndWide from '@/assets/paper/cloth-end-1920.webp'
import clothEndLarge from '@/assets/paper/cloth-end-3840.webp'
import clothEndPhone from '@/assets/paper/cloth-end-phone.webp'
import clothStartWide from '@/assets/paper/cloth-start-1920.webp'
import clothStartLarge from '@/assets/paper/cloth-start-3840.webp'
import clothStartPhone from '@/assets/paper/cloth-start-phone.webp'
import clothScrap from '@/assets/paper/scrap-cloth.webp'
import type { Sheet } from '@/components/site/sheets'
import tears from '@/components/site/tears.module.scss'
import type { Method } from '@/payload-types'

/** All of them are torn along lines of the same height. */
const sheet = (
  tear: string | undefined,
  phone: StaticImageData,
  wide: StaticImageData,
  large: StaticImageData,
): Sheet => ({
  phone,
  wide,
  large,
  tear,
  top: { phone: -4.341, wide: -1.458 },
})

interface Material {
  /** White paper on the upper edge of the material. */
  start: Sheet
  /** The material itself on the upper edge of the next section. */
  end: Sheet
  scrap: StaticImageData
}

/** The paper of each direction: its own color, close to what the hands work with. */
export const materials: Record<Method['theme'], Material> = {
  paint: {
    start: sheet(tears.paintStart, paintStartPhone, paintStartWide, paintStartLarge),
    end: sheet(tears.paintEnd, paintEndPhone, paintEndWide, paintEndLarge),
    scrap: paintScrap,
  },
  photo: {
    start: sheet(tears.photoStart, photoStartPhone, photoStartWide, photoStartLarge),
    end: sheet(tears.photoEnd, photoEndPhone, photoEndWide, photoEndLarge),
    scrap: photoScrap,
  },
  clay: {
    start: sheet(tears.clayStart, clayStartPhone, clayStartWide, clayStartLarge),
    end: sheet(tears.clayEnd, clayEndPhone, clayEndWide, clayEndLarge),
    scrap: clayScrap,
  },
  sand: {
    start: sheet(tears.sandStart, sandStartPhone, sandStartWide, sandStartLarge),
    end: sheet(tears.sandEnd, sandEndPhone, sandEndWide, sandEndLarge),
    scrap: sandScrap,
  },
  cards: {
    start: sheet(tears.cardsStart, cardsStartPhone, cardsStartWide, cardsStartLarge),
    end: sheet(tears.cardsEnd, cardsEndPhone, cardsEndWide, cardsEndLarge),
    scrap: cardsScrap,
  },
  cloth: {
    start: sheet(tears.clothStart, clothStartPhone, clothStartWide, clothStartLarge),
    end: sheet(tears.clothEnd, clothEndPhone, clothEndWide, clothEndLarge),
    scrap: clothScrap,
  },
}
