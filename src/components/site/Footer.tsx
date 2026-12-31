import Link from 'next/link'

import { typograph } from '@/lib/typograph'
import type { Site } from '@/lib/content'

import styles from './Footer.module.scss'
import { footerPages } from './navigation'
import { footerSheets } from './footer-sheets'
import { TornSheet } from './TornSheet'

export const Footer = ({ settings: { name, tagline }, contacts }: Site) => (
  <footer className={styles.footer}>
    <div className={styles.paper}>
      <div />
    </div>
    <TornSheet sheet={footerSheets.green} />
    <div className={styles.white}>
      <TornSheet sheet={footerSheets.white} />
    </div>
    <div className={styles.cream}>
      <TornSheet sheet={footerSheets.cream} />
    </div>
    <div className={styles.latte}>
      <TornSheet sheet={footerSheets.latte} />
    </div>
    <div className={styles.columns}>
      <div className={styles.who}>
        <p className={styles.name}>{name}</p>
        {tagline && <p>{typograph(tagline)}</p>}
      </div>
      <ul>
        {footerPages.map(({ href, label }) => (
          <li key={href}>
            <Link href={href}>{label}</Link>
          </li>
        ))}
      </ul>
      {contacts && (
        <ul>
          <li>
            <a href={contacts.telegram}>Telegram</a>
          </li>
          <li>
            <a href={contacts.instagram}>Instagram</a>
          </li>
          <li>{typograph(`${contacts.office.city}, ${contacts.office.street}`)}</li>
        </ul>
      )}
      <p className={styles.copyright}>
        © {new Date().getFullYear()} {name}
      </p>
    </div>
  </footer>
)
