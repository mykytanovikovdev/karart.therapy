import { toLines } from '@/lib/lines'
import { typograph } from '@/lib/typograph'
import type { HomePage } from '@/payload-types'

import styles from './Requests.module.scss'

/** What people come with, as messages in a chat. The last one is the answer. */
export const Requests = ({ title, items, text }: HomePage['requests']) => (
  <section className={styles.requests} data-thread="requests">
    <div className={styles.columns}>
      <h2 data-thread="requests-title">{typograph(title)}</h2>
      <div className={styles.chat} data-thread="chat">
        <ul>
          {toLines(items).map((item) => (
            <li key={item} data-thread="message">
              {typograph(item)}
            </li>
          ))}
        </ul>
        <p className={styles.answer} data-thread="answer">
          {typograph(text)}
        </p>
      </div>
    </div>
  </section>
)
