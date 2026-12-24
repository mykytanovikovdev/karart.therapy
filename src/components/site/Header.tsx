import Link from 'next/link'

import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'

import { ButtonLink } from './ButtonLink'
import styles from './Header.module.scss'
import { MobileMenu } from './MobileMenu'
import { mainPages } from './navigation'
import { NavLink } from './NavLink'

export function Header({ name }: { name?: string }) {
  const links = mainPages.map((page) => <NavLink key={page.href} {...page} />)

  return (
    <>
      <a href="#main" className={styles.skip}>
        {ui.menu.skip}
      </a>
      <header className={styles.header}>
        <div className={styles.row}>
          <Link href={pagePaths.home} className={styles.logo}>
            {name ?? ui.pages.home}
          </Link>
          <nav className={styles.nav} aria-label={ui.menu.label}>
            {links}
            <ButtonLink href={pagePaths.contacts} isCompact>
              {ui.booking.short}
            </ButtonLink>
          </nav>
          <MobileMenu>
            {links}
            <ButtonLink href={pagePaths.contacts}>{ui.booking.full}</ButtonLink>
          </MobileMenu>
        </div>
      </header>
      <noscript>
        <nav className={styles.plainNav} aria-label={ui.menu.label}>
          {links}
        </nav>
      </noscript>
    </>
  )
}
