import { NeedleShape } from '@/components/site/NeedleShape'

import styles from './Thread.module.scss'

/** Lines are sewn into the layer, and the needle lies on top of them. */
export const Needle = () => (
  <>
    <g data-thread="layer" />
    <g data-thread="needle" className={styles.needle}>
      <NeedleShape />
    </g>
  </>
)
