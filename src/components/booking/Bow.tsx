import styles from './Bow.module.scss'

const STROKES = [
  'M4 74C40 60 74 66 110 62',
  'M110 62C92 40 62 16 42 24S34 58 62 62s34 0 48 0c18-22 48-46 68-38s8 34-20 38-34 0-48 0',
  'M110 62C104 76 98 88 88 100',
  'M110 62c6 14 14 26 26 36',
]

/** The thread is tied: the request is sent. */
export const Bow = () => (
  <svg viewBox="0 0 220 110" className={styles.bow} aria-hidden>
    {STROKES.map((stroke) => (
      <path key={stroke} d={stroke} pathLength={1} />
    ))}
  </svg>
)
