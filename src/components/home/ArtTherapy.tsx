import Link from 'next/link'

import { Paragraphs } from '@/components/page/Paragraphs'
import { edges } from '@/components/page/sheets'
import { TornEdge } from '@/components/site/TornSheet'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { HomePage } from '@/payload-types'

import styles from './ArtTherapy.module.scss'
import { homeEdges } from './sheets'

export const ArtTherapy = ({
  title,
  highlight,
  text,
  noteTitle,
  noteText,
}: HomePage['artTherapy']) => (
  <section className={styles.section} data-thread="art-therapy">
    <TornEdge sheets={edges.artTherapyStart} />
    <div className={styles.columns}>
      <h2>{typograph(title)}</h2>
      <p className={styles.highlight} data-thread="highlight">
        {typograph(highlight)}
      </p>
      <div className={styles.text}>
        <Paragraphs text={text} />
      </div>
      <div className={styles.note} data-thread="note">
        <h3>{typograph(noteTitle)}</h3>
        <Paragraphs text={noteText} />
        <Link href={pagePaths['art-therapy']}>{typograph(ui.home.aboutArtTherapy)}</Link>
      </div>
    </div>
    <TornEdge sheets={homeEdges.artTherapyEnd} at="end" />
  </section>
)
