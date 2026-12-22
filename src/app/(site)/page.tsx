import { ui } from '@/content/ui.ru'

import styles from './page.module.scss'

export default function HomePage() {
  return (
    <main className={styles.placeholder}>
      <h1>{ui.placeholder.title}</h1>
      <p>{ui.placeholder.text}</p>
    </main>
  )
}
