import { ButtonLink } from '@/components/site/ButtonLink'
import { edges } from '@/components/site/sheets'
import { TornEdge } from '@/components/site/TornSheet'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './Closing.module.scss'

export const Closing = ({ title, text }: { title: string; text: string }) => (
  <section className={styles.section} data-thread="closing" data-ends="latte">
    <TornEdge sheets={edges.closingStart} />
    <div className={styles.content}>
      <h2 data-thread="closing-title">{typograph(title)}</h2>
      <p data-thread="closing-text">{typograph(text)}</p>
      <div className={styles.button} data-thread="closing-button">
        <ButtonLink href={pagePaths.contacts}>{ui.booking.full}</ButtonLink>
      </div>
    </div>
  </section>
)
