import Link from 'next/link'
import { notFound } from 'next/navigation'

import { MethodDrawing } from '@/components/method/MethodDrawing'
import { OnThread } from '@/components/method/OnThread'
import { Invitation } from '@/components/page/Invitation'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { PageIntro } from '@/components/site/PageIntro'
import { getMethods, getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'
import { methodPath } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('methods-page')

export default async function MethodsPage() {
  const [page, methods] = await Promise.all([getPage('methods-page'), getMethods()])
  if (!page) notFound()

  return (
    <>
      <Breadcrumbs slug="methods-page" title={page.title} />
      <PageIntro title={page.title} lead={page.lead} />
      {methods.length > 0 && (
        <div className={styles.section}>
          <ul role="list" className={styles.methods}>
            {methods.map(({ id, slug, title, lead, theme }) => (
              <li key={id}>
                <Link href={methodPath(slug)}>
                  <OnThread>
                    <MethodDrawing theme={theme} />
                  </OnThread>
                  <div className={styles.words}>
                    <h2>{typograph(title)}</h2>
                    <p>{typograph(lead)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Invitation {...page.closing} paper="cream" />
    </>
  )
}
