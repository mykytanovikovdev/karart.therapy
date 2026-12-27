import { TornEdge } from '@/components/site/TornSheet'
import { ui } from '@/content/ui.ru'
import { typograph } from '@/lib/typograph'
import type { Method } from '@/payload-types'

import styles from './MaterialSection.module.scss'
import { materials } from './materials'

/** What the hands will work with, on a sheet of its own color. */
export const MaterialSection = ({ theme, text }: { theme: Method['theme']; text: string }) => (
  <section className={`${styles.section} ${styles[theme]}`}>
    <TornEdge sheets={[materials[theme].start]} />
    <div className={styles.content}>
      <h2>{ui.methods.materials}</h2>
      <p>{typograph(text)}</p>
    </div>
  </section>
)
