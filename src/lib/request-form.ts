import { ui } from '@/content/ui.ru'
import type { VisitorRequest } from '@/payload-types'

export const ADULT_AGE = 18
export const MAX_AGE = 120
export const MAX_LENGTH = { name: 100, contact: 200, preferredTime: 200, message: 600 } as const

/** People do not see this field, so only a program fills it in. */
export const TRAP_FIELD = 'subject'
export const TOKEN_FIELD = 'token'
/** Holds the number of an event. Its date answers the question about the time. */
export const EVENT_FIELD = 'event'

const CONTACT_METHODS = ['telegram', 'whatsapp', 'phone', 'email'] as const
const GENDERS = ['female', 'male', 'other'] as const

type Answers = Pick<
  VisitorRequest,
  'name' | 'contact' | 'preferredTime' | 'message' | 'age' | 'gender' | 'consent'
> & { contactMethod?: VisitorRequest['contactMethod'] }

export type Mistakes = Partial<Record<keyof Answers, string>>

/** How sending has ended, see docs/request-form.md. */
export type Outcome =
  | 'sent'
  | 'mistakes'
  | 'tooOften'
  | 'notChecked'
  | 'closed'
  | 'eventClosed'
  | 'unavailable'
  | 'offline'

export interface Reply {
  /** Only the browser can notice that there is no connection. */
  outcome: Exclude<Outcome, 'offline'>
  mistakes?: Mistakes
}

/** They cannot be seen, but break one line into several or turn a text backwards. */
const INVISIBLE = /(?!\n)[\p{Cc}\p{Cf}]/gu

function readParagraphs(form: FormData, name: string): string {
  const value = form.get(name)
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(INVISIBLE, '').trim()
}

/** One line: only the message may have more of them. */
export const readText = (form: FormData, name: string): string =>
  readParagraphs(form, name).replace(/\s+/g, ' ')

export function readAnswers(form: FormData): Answers {
  const age = readText(form, 'age')
  return {
    name: readText(form, 'name'),
    contactMethod: CONTACT_METHODS.find((method) => method === form.get('contactMethod')),
    contact: readText(form, 'contact'),
    preferredTime: readText(form, 'preferredTime') || undefined,
    message: readParagraphs(form, 'message') || undefined,
    age: age ? Number(age) : undefined,
    gender: GENDERS.find((gender) => gender === form.get('gender')),
    consent: form.get('consent') === 'on',
  }
}

const isContact = (method: VisitorRequest['contactMethod'], contact: string): boolean => {
  switch (method) {
    case 'telegram':
      return contact !== ''
    case 'email':
      return /^\S+@\S+\.\S+$/.test(contact)
    case 'whatsapp':
    case 'phone':
      return contact.replace(/\D/g, '').length >= 8
  }
}

function findAgeMistake(age: number): string | undefined {
  if (!Number.isInteger(age) || age < 1 || age > MAX_AGE) return ui.booking.mistakes.age
  return age < ADULT_AGE ? ui.booking.mistakes.minor : undefined
}

/** The same rules in the browser and on the server. */
export function findMistakes(form: FormData): Mistakes {
  const { name, contactMethod, contact, preferredTime, age, consent } = readAnswers(form)
  const { mistakes } = ui.booking
  const found: Mistakes = {}

  if (!name) found.name = mistakes.name
  if (!contactMethod) found.contactMethod = mistakes.contactMethod
  else if (!isContact(contactMethod, contact)) found.contact = mistakes.contact[contactMethod]
  if (!preferredTime && !readText(form, EVENT_FIELD)) found.preferredTime = mistakes.preferredTime
  if (typeof age === 'number') found.age = findAgeMistake(age)
  if (!consent) found.consent = mistakes.consent

  for (const [field, length] of Object.entries(MAX_LENGTH)) {
    if (readParagraphs(form, field).length > length) {
      found[field as keyof typeof MAX_LENGTH] = mistakes.tooLong(length)
    }
  }
  return found
}

export const hasMistakes = (mistakes: Mistakes): boolean => Object.values(mistakes).some(Boolean)
