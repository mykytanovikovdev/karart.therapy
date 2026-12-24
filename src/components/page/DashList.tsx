import { toLines } from '@/lib/lines'
import { typograph } from '@/lib/typograph'

import styles from './DashList.module.scss'

export const DashList = ({ items }: { items: string }) => (
  // Safari takes a list without markers for plain text, the role brings it back.
  <ul role="list" className={styles.list}>
    {toLines(items).map((item) => (
      <li key={item}>{typograph(item)}</li>
    ))}
  </ul>
)
