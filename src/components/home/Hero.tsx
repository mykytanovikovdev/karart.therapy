import type { StaticImageData } from 'next/image'

import greenScrap from '@/assets/paper/scrap-green.webp'
import latteScrap from '@/assets/paper/scrap-latte.webp'
import linenScrap from '@/assets/paper/scrap-linen.webp'
import { ButtonLink } from '@/components/site/ButtonLink'
import { Photo } from '@/components/site/Photo'
import { edges } from '@/components/site/sheets'
import { TornEdge } from '@/components/site/TornSheet'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { isLoaded } from '@/lib/content'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { HomePage } from '@/payload-types'

import styles from './Hero.module.scss'

const SMALL_PHOTO = '(width >= 760px) 190px, 40vw'

const Scrap = ({ image, className }: { image: StaticImageData; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- prepared in the size it is shown in
  <img src={image.src} width={image.width} height={image.height} alt="" className={className} />
)

export function Hero({ page }: { page: HomePage }) {
  const { title, slogan, lead, portrait, photo, photoAbove } = page

  return (
    <section className={styles.hero}>
      <div className={styles.columns} data-thread="hero">
        <div>
          <h1>{typograph(title)}</h1>
          <p className={styles.slogan}>{typograph(slogan)}</p>
          <p className={styles.lead}>{typograph(lead)}</p>
          <ButtonLink href={pagePaths.contacts}>{ui.booking.full}</ButtonLink>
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
          <Scrap image={greenScrap} className={styles.green} />
          <Scrap image={latteScrap} className={styles.latte} />
          {isLoaded(portrait) && (
            <Photo
              photo={portrait}
              sizes="(width >= 760px) 330px, 60vw"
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
      <TornEdge sheets={edges.heroEnd} at="end" />
    </section>
  )
}
