import { edges } from '@/components/site/sheets'
import { TornEdge } from '@/components/site/TornSheet'
import { typograph } from '@/lib/typograph'

import styles from './Steps.module.scss'

export const Steps = ({ title, steps }: { title: string; steps: string[] }) => (
  <section className={styles.section} data-thread="steps">
    <TornEdge sheets={edges.stepsStart} />
    <div className={styles.columns}>
      <h2 data-thread="steps-title">{typograph(title)}</h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step}>
            <span className={styles.number} data-thread="step" aria-hidden>
              {index + 1}
            </span>
            <p>{typograph(step)}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
)
