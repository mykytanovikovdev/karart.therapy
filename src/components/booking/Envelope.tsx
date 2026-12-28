import styles from './Envelope.module.scss'

const CHECK = 'M130 118C137 124 142 130 147 136 155 120 166 106 180 92'

/** The letter goes into the envelope, and the thread ticks it off: the request is sent. */
export const Envelope = () => (
  <div className={styles.envelope} aria-hidden>
    <div className={styles.back} />
    <div className={styles.letter} />
    <div className={styles.sides} />
    <div className={styles.bottom} />
    <div className={styles.flap} />
    <svg viewBox="0 0 300 200" className={styles.seal}>
      <path
        d="M150 84c12-2 21 2 28 10s11 16 9 27-7 20-17 25-20 7-30 3-20-10-24-20-4-20 2-29 19-14 32-16z"
        className={styles.patch}
      />
      {[styles.thread, styles.shine].map((className) => (
        <path key={className} d={CHECK} pathLength={1} className={className} />
      ))}
    </svg>
  </div>
)
