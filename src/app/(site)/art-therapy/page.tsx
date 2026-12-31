import { notFound } from 'next/navigation'

import { Columns } from '@/components/page/Columns'
import { Invitation } from '@/components/page/Invitation'
import { Opening } from '@/components/page/Opening'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Picture } from '@/components/page/Picture'
import { Section } from '@/components/page/Section'
import { Statement } from '@/components/page/Statement'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('art-therapy')

export default async function ArtTherapyPage() {
  const page = await getPage('art-therapy')
  if (!page) notFound()

  const { title, lead, about, reasons, studies, closing } = page

  return (
    <>
      <Breadcrumbs slug="art-therapy" title={title} />
      <Opening title={title} lead={lead} picture={<Picture name="tangle" />} />
      <Statement {...about} />
      <Section paper="cream">
        <h2>{typograph(reasons.title)}</h2>
        <div className={styles.reasons}>
          {reasons.items.map((reason) => (
            <div key={reason.id}>
              <h3>{typograph(reason.title)}</h3>
              <Paragraphs text={reason.text} />
            </div>
          ))}
        </div>
      </Section>
      <Section paper="afterCream">
        <h2>{typograph(studies.title)}</h2>
        <div className={styles.about}>
          <Paragraphs text={studies.text} />
        </div>
        {studies.items.map((study) => (
          <article key={study.id} className={styles.study}>
            <Columns title={study.title} level={3}>
              <Paragraphs text={study.text} />
              <p className={styles.source}>
                <a href={study.link}>{study.source}</a>
              </p>
            </Columns>
          </article>
        ))}
      </Section>
      <Invitation {...closing} />
    </>
  )
}
