import { DefaultNavClient, NavHamburger, NavWrapper } from '@payloadcms/next/client'
import { getNavGroups } from '@payloadcms/ui/shared'
import type { NavPreferences, PayloadRequest, ServerProps } from 'payload'
import { PREFERENCE_KEYS } from 'payload/shared'

import { LogoutLink } from './LogoutLink'
import { inSiteOrder } from './nav-order'

interface NavProps extends ServerProps {
  req: PayloadRequest
}

async function getPreferences({ payload, user }: PayloadRequest): Promise<NavPreferences> {
  const { docs } = await payload.find({
    collection: 'payload-preferences',
    depth: 0,
    limit: 1,
    pagination: false,
    where: { key: { equals: PREFERENCE_KEYS.NAV }, 'user.value': { equals: user?.id } },
  })
  return (docs[0]?.value ?? {}) as unknown as NavPreferences
}

/** The menu of Payload with another order. It has no setting for that, so the parts are put together here. */
export async function Nav({ req, permissions, visibleEntities }: NavProps) {
  if (!permissions || !visibleEntities) return null
  const groups = getNavGroups(permissions, visibleEntities, req.payload.config, req.i18n)

  return (
    <NavWrapper baseClass="nav">
      <nav className="nav__wrap">
        <DefaultNavClient groups={inSiteOrder(groups)} navPreferences={await getPreferences(req)} />
        <div className="nav__controls">
          <LogoutLink />
        </div>
      </nav>
      <div className="nav__header">
        <div className="nav__header-content">
          <NavHamburger baseClass="nav" />
        </div>
      </div>
    </NavWrapper>
  )
}
