import { ui } from '@/content/ui.ru'
import { ACCESS_LOGOUT } from '@/security/access-logout'

export function NoAccount() {
  return (
    <>
      <p>{ui.account.missing}</p>
      <a href={ACCESS_LOGOUT}>{ui.account.changeEmail}</a>
    </>
  )
}
