import {
  RichText,
  TextJSXConverter,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import { ui } from '@/content/ui.ru'
import { toSections } from '@/lib/text-sections'
import { typograph } from '@/lib/typograph'
import type { RulesPage } from '@/payload-types'

import { PageIntro } from './PageIntro'
import styles from './ReadingPage.module.scss'

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: ({ node, ...rest }) => {
    const convert = TextJSXConverter.text
    return typeof convert === 'function'
      ? convert({ ...rest, node: { ...node, text: typograph(node.text) } })
      : typograph(node.text)
  },
})

interface ReadingPageProps {
  page: Pick<RulesPage, 'title' | 'lead' | 'content'>
  /** Offered under the text. */
  file?: RulesPage['consent']
}

export function ReadingPage({ page: { title, lead, content }, file }: ReadingPageProps) {
  const sections = toSections(content)
  const headings = sections.flatMap(({ heading }) => heading ?? [])

  return (
    <>
      <PageIntro title={title} lead={lead} />
      <div className={styles.page}>
        {headings.length > 1 && (
          <nav className={styles.contents} aria-label={ui.contents}>
            <ul>
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a href={`#${heading.id}`}>{typograph(heading.title)}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className={styles.text}>
          {sections.map(({ heading, nodes }) => (
            <section key={heading?.id ?? ''} id={heading?.id}>
              {heading && <h2>{typograph(heading.title)}</h2>}
              <RichText
                converters={converters}
                data={{ root: { ...content.root, children: nodes } }}
                disableContainer
              />
            </section>
          ))}
          {typeof file === 'object' && file?.url && (
            <a href={file.url} download className={styles.download}>
              {ui.download(file.title)}
            </a>
          )}
        </div>
      </div>
    </>
  )
}
