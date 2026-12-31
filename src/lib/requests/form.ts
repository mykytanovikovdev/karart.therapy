import { booking } from '@/content/booking.ru'
import type { VisitorRequest } from '@/payload-types'

export const ADULT_AGE = 18
export const MAX_AGE = 120
export const MAX_LENGTH = {
  name: 100,
  contact: 200,
  confirmationEmail: 200,
  preferredTime: 200,
  message: 600,
} as const

/** People do not see this field, so only a program fills it in. */
export const TRAP_FIELD = 'subject'
export const TOKEN_FIELD = 'token'
/** Holds the number of an event. With it only the contact, the age and the consent are read. */
export const EVENT_FIELD = 'event'

const keysOf = <T extends string>(labels: Record<T, string>) => Object.keys(labels) as T[]

type Answers = Pick<
  VisitorRequest,
  | 'name'
  | 'contact'
  | 'confirmationEmail'
  | 'preferredTime'
  | 'message'
  | 'age'
  | 'gender'
  | 'consent'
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

/** The same address in other letters must not pass the limit of letters. */
const readEmail = (form: FormData, name: string) => readText(form, name).toLowerCase()

function readMeetingAnswers(form: FormData) {
  return {
    preferredTime: readText(form, 'preferredTime') || undefined,
    message: readParagraphs(form, 'message') || undefined,
    gender: keysOf(booking.genders).find((gender) => gender === form.get('gender')),
  }
}

export function readAnswers(form: FormData): Answers {
  const contactMethod = keysOf(booking.contactMethods).find(
    (method) => method === form.get('contactMethod'),
  )
  const isEmail = contactMethod === 'email'
  const age = readText(form, 'age')
  return {
    name: readText(form, 'name'),
    contactMethod,
    contact: isEmail ? readEmail(form, 'contact') : readText(form, 'contact'),
    confirmationEmail: isEmail ? undefined : readEmail(form, 'confirmationEmail') || undefined,
    age: age ? Number(age) : undefined,
    consent: form.get('consent') === 'on',
    ...(!readText(form, EVENT_FIELD) && readMeetingAnswers(form)),
  }
}

/** One address and nothing else: a letter goes to it. */
const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[\p{L}\d.-]+\.\p{L}{2,}$/u

const isContact = (method: VisitorRequest['contactMethod'], contact: string): boolean => {
  switch (method) {
    case 'telegram':
      return contact !== ''
    case 'email':
      return EMAIL.test(contact)
    case 'whatsapp':
    case 'phone':
      return contact.replace(/\D/g, '').length >= 8
  }
}

/** Nobody talks to a person before an event, so there the age has to be given. */
function findAgeMistake(age: Answers['age'], isForEvent: boolean): string | undefined {
  const { mistakes } = booking
  if (typeof age !== 'number') return isForEvent ? mistakes.eventAge : undefined
  if (!Number.isInteger(age) || age < 1 || age > MAX_AGE) {
    return isForEvent ? mistakes.eventAge : mistakes.age
  }
  return age < ADULT_AGE ? mistakes.minor : undefined
}

/** The same rules in the browser and on the server. */
export function findMistakes(form: FormData): Mistakes {
  const { name, contactMethod, contact, confirmationEmail, preferredTime, age, consent } =
    readAnswers(form)
  const isForEvent = readText(form, EVENT_FIELD) !== ''
  const { mistakes } = booking
  const found: Mistakes = {}

  if (!name) found.name = mistakes.name
  if (!contactMethod) found.contactMethod = mistakes.contactMethod
  else if (!isContact(contactMethod, contact)) found.contact = mistakes.contact[contactMethod]
  if (confirmationEmail && !EMAIL.test(confirmationEmail)) {
    found.confirmationEmail = mistakes.contact.email
  }
  if (!preferredTime && !isForEvent) found.preferredTime = mistakes.preferredTime
  const ageMistake = findAgeMistake(age, isForEvent)
  if (ageMistake) found.age = ageMistake
  if (!consent) found.consent = mistakes.consent

  for (const [field, length] of Object.entries(MAX_LENGTH)) {
    if (readParagraphs(form, field).length > length) {
      found[field as keyof typeof MAX_LENGTH] = mistakes.tooLong(length)
    }
  }
  return found
}

export const hasMistakes = (mistakes: Mistakes): boolean => Object.values(mistakes).some(Boolean)
