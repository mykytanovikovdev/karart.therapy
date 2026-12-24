import type { DashboardViewServerProps } from '@payloadcms/next/views'
import { getTranslation } from '@payloadcms/translations'
import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'

import { ui } from '@/content/ui.ru'

import styles from './Dashboard.module.scss'
import { inSiteOrder } from './nav-order'
import { NewRequests } from './NewRequests'

interface Item {
  href: string
  title: string
  hint?: string
}

const tasks: Item[] = [
  { href: '/admin/collections/events/create', ...ui.dashboard.tasks.event },
  { href: '/admin/collections/services', ...ui.dashboard.tasks.prices },
  { href: '/admin/collections/media/create', ...ui.dashboard.tasks.photo },
  { href: '/admin/globals/contacts', ...ui.dashboard.tasks.contacts },
]

const Links = ({ items, className = '' }: { items: Item[]; className?: string }) => (
  <ul className={`${styles.links} ${className}`}>
    {items.map(({ href, title, hint }) => (
      <li key={href}>
        <Link href={href}>
          <strong>{title}</strong>
          {hint && <span>{hint}</span>}
        </Link>
      </li>
    ))}
  </ul>
)

/** Starts from what a person came to do; below is everything that the account may open. */
export function Dashboard({ navGroups = [], i18n, payload, user }: DashboardViewServerProps) {
  const descriptions = new Map<string, string | undefined>(
    [...payload.config.collections, ...payload.config.globals].map(({ slug, admin }) => [
      slug,
      typeof admin.description === 'string' ? admin.description : undefined,
    ]),
  )

  return (
    <Gutter className={styles.dashboard}>
      <NewRequests payload={payload} user={user} />
      <section>
        <h1>{ui.dashboard.question}</h1>
        <Links items={tasks} className={styles.tasks} />
      </section>
      {inSiteOrder(navGroups).map(({ label, entities }) => (
        <section key={label}>
          <h2>{label}</h2>
          <Links
            items={entities.map((entity) => ({
              href: `/admin/${entity.type}/${entity.slug}`,
              title: getTranslation(entity.label, i18n),
              hint: descriptions.get(entity.slug),
            }))}
          />
        </section>
      ))}
    </Gutter>
  )
}
