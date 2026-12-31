'use client'

import { LogOutIcon } from '@payloadcms/ui'

import { account } from '@/content/admin.ru'
import { forgetEditor } from '@/lib/admin/editor-mark'
import { ACCESS_LOGOUT } from '@/security/access-logout'

/** Payload would only forget the account, and Cloudflare Access would sign it in again. */
export function LogoutLink() {
  return (
    <a className="nav__log-out" href={ACCESS_LOGOUT} title={account.signOut} onClick={forgetEditor}>
      <LogOutIcon />
    </a>
  )
}
