import type { VisitorRequest } from '@/payload-types'

type ContactMethod = VisitorRequest['contactMethod']

const TELEGRAM_NAME = /^(?:(?:https:\/\/)?t\.me\/|@)?([a-z]\w{3,31})$/i
const EMAIL = /^[\w.+-]+@[a-z\d.-]+\.[a-z]{2,}$/i

const toPhone = (contact: string) => {
  const phone = contact.replace(/[\s().-]/g, '')
  return /^\+?\d{7,15}$/.test(phone) ? phone : undefined
}

/**
 * A visitor types the contact by hand, so only what is surely a name, a number or an address
 * becomes a link. Messengers need a number with the code of the country.
 */
export function contactLink(method: ContactMethod, contact: string): string | undefined {
  const value = contact.trim()
  const phone = toPhone(value)
  const international = phone?.startsWith('+') ? phone : undefined

  switch (method) {
    case 'telegram': {
      const name = TELEGRAM_NAME.exec(value)?.[1] ?? international
      return name && `https://t.me/${name}`
    }
    case 'whatsapp':
      return international && `https://wa.me/${international.slice(1)}`
    case 'phone':
      return phone && `tel:${phone}`
    case 'email':
      return EMAIL.test(value) ? `mailto:${value}` : undefined
  }
}
