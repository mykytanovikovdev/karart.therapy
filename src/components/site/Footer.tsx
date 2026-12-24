import Link from 'next/link'

import { typograph } from '@/lib/typograph'
import type { Site } from '@/lib/content'

import styles from './Footer.module.scss'
import { footerPages } from './navigation'
import { footerSheets } from './sheets'
import { TornSheet } from './TornSheet'

export const Footer = ({ settings: { name, tagline }, contacts }: Site) => (
  <footer className={styles.footer}>
    {footerSheets.map((sheet) => (
      <TornSheet key={sheet.phone.image.src} sheet={sheet} />
    ))}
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
