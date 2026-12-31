import greenScrap from '@/assets/paper/scrap-green.webp'
import latteScrap from '@/assets/paper/scrap-latte.webp'
import linenScrap from '@/assets/paper/scrap-linen.webp'
import { ButtonLink } from '@/components/site/ButtonLink'
import { onTablet } from '@/components/site/media'
import { Photo } from '@/components/site/Photo'
import { Scrap } from '@/components/site/Scrap'
import { TornEdge } from '@/components/site/TornSheet'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { isLoaded } from '@/lib/content'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { HomePage } from '@/payload-types'

import styles from './Hero.module.scss'
import { homeEdges } from './sheets'

const SMALL_PHOTO = `${onTablet} 190px, 40vw`

export function Hero({ page }: { page: HomePage }) {
  const { title, slogan, lead, portrait, photo, photoAbove } = page

  return (
    <section className={styles.hero}>
      <div className={styles.columns} data-thread="hero">
        <div>
          <h1>{typograph(title)}</h1>
          <p className={styles.slogan}>{typograph(slogan)}</p>
          <p className={styles.lead}>{typograph(lead)}</p>
          <ButtonLink href={pagePaths.booking}>{ui.booking.full}</ButtonLink>
        </div>
        {/* From the lowest piece to the highest one. */}
        <div className={styles.collage} data-thread="collage">
          <Scrap image={linenScrap} className={styles.linen} />
          {isLoaded(photoAbove) && (
            <TornPhoto
              photo={photoAbove}
              tear="upright-2"
              sizes={SMALL_PHOTO}
              className={styles.above}
            />
          )}
          <Scrap image={greenScrap} isMain className={styles.green} />
          <Scrap image={latteScrap} className={styles.latte} />
          {isLoaded(portrait) && (
            <Photo
              photo={portrait}
              sizes={`${onTablet} 330px, 60vw`}
              isFirst
              className={styles.portrait}
            />
          )}
          {isLoaded(photo) && (
            <TornPhoto
              photo={photo}
              tear="upright-1"
              sizes={SMALL_PHOTO}
              className={styles.below}
            />
          )}
        </div>
      </div>
      <TornEdge sheets={homeEdges.heroEnd} at="end" />
    </section>
  )
}
