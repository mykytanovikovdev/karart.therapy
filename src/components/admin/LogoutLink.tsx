import { LogOutIcon } from '@payloadcms/ui'

import { ui } from '@/content/ui.ru'
import { ACCESS_LOGOUT } from '@/security/access-logout'

/** Payload would only forget the account, and Cloudflare Access would sign it in again. */
export function LogoutLink() {
  return (
    <a className="nav__log-out" href={ACCESS_LOGOUT} title={ui.account.signOut}>
      <LogOutIcon />
    </a>
  )
}
