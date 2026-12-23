import Link from 'next/link'
import type { ServerProps } from 'payload'

import { ui } from '@/content/ui.ru'

import styles from './NewRequests.module.scss'

export async function NewRequests({ payload, user }: Pick<ServerProps, 'payload' | 'user'>) {
  const { totalDocs } = await payload.count({
    collection: 'requests',
    where: { status: { equals: 'new' } },
    overrideAccess: false,
    user,
  })

  return (
    <Link
      href="/admin/collections/requests"
      className={totalDocs > 0 ? `${styles.notice} ${styles.waiting}` : styles.notice}
    >
      {ui.requests.waiting(totalDocs)}
    </Link>
  )
}
