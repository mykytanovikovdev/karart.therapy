import { Paragraphs } from '@/components/page/Paragraphs'
import { ui } from '@/content/ui.ru'

import styles from './MethodSteps.module.scss'

/** How a meeting goes: the talk, the work and the words again. */
export const MethodSteps = ({ texts }: { texts: [string, string, string] }) => (
  <ol role="list" className={styles.steps}>
    {texts.map((text, index) => (
      <li key={text}>
        <span className={styles.number} aria-hidden>
          {index + 1}
        </span>
        <div className={styles.text}>
          <h3>{ui.methods.steps[index]}</h3>
          <Paragraphs text={text} />
        </div>
      </li>
    ))}
  </ol>
)
