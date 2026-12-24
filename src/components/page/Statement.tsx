import { typograph } from '@/lib/typograph'

import { Paragraphs } from './Paragraphs'
import { Section } from './Section'
import styles from './Statement.module.scss'

interface StatementProps {
  title: string
  highlight: string
  text: string
}

export const Statement = ({ title, highlight, text }: StatementProps) => (
  <Section>
    <h2 className={styles.title}>{typograph(title)}</h2>
    <p className={styles.highlight}>{typograph(highlight)}</p>
    <div className={styles.text}>
      <Paragraphs text={text} />
    </div>
  </Section>
)
