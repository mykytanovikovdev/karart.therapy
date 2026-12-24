import type { StaticImageData } from 'next/image'
import Link from 'next/link'

import cards from '@/assets/drawings/cards.svg'
import clay from '@/assets/drawings/clay.svg'
import cloth from '@/assets/drawings/cloth.svg'
import paint from '@/assets/drawings/paint.svg'
import photo from '@/assets/drawings/photo.svg'
import sand from '@/assets/drawings/sand.svg'
import { ButtonLink } from '@/components/site/ButtonLink'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { Method } from '@/payload-types'

import styles from './Methods.module.scss'

// Next.js types an imported SVG as `any`: plugins may turn it into a component.
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
const drawings: Record<Method['theme'], StaticImageData> = {
  cards,
  clay,
  cloth,
  paint,
  photo,
  sand,
}
/* eslint-enable @typescript-eslint/no-unsafe-assignment */

export const Methods = ({ title, methods }: { title: string; methods: Method[] }) => (
  <section className={styles.section} data-thread="methods">
    <div className={styles.content}>
      <h2>{typograph(title)}</h2>
      {methods.map(({ id, title: name, slug, lead, linkText, theme }) => (
        <article key={id} className={styles.method}>
          <Drawing image={drawings[theme]} />
          <div>
            <h3>{typograph(name)}</h3>
            <p>{typograph(lead)}</p>
            <Link href={`${pagePaths['methods-page']}/${slug}`}>
              {typograph(linkText ?? ui.home.aboutMethod(name))}
            </Link>
          </div>
        </article>
      ))}
      <div>
        <ButtonLink href={pagePaths['methods-page']}>{ui.home.allMethods}</ButtonLink>
      </div>
    </div>
  </section>
)

const Drawing = ({ image }: { image: StaticImageData }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a vector has one size
  <img src={image.src} width={image.width} height={image.height} alt="" loading="lazy" />
)
