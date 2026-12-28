'use client'

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react'

import button from '@/components/site/ButtonLink.module.scss'
import { ui } from '@/content/ui.ru'
import { pagePaths, SEND_REQUEST_PATH } from '@/lib/paths'
import {
  findMistakes,
  hasMistakes,
  MAX_LENGTH,
  TOKEN_FIELD,
  TRAP_FIELD,
  type Mistakes,
  type Outcome,
  type Reply,
} from '@/lib/request-form'
import { typograph } from '@/lib/typograph'

import { described, Field, Mistake } from './Field'
import styles from './RequestForm.module.scss'
import { createPersonCheck, type PersonCheck } from './turnstile'

type ContactMethod = keyof typeof ui.booking.contactMethods

const SEND_TIMEOUT = 20 * 1000
const CONTACT_INPUT = {
  telegram: { type: 'text', autoComplete: 'off' },
  whatsapp: { type: 'tel', autoComplete: 'tel' },
  phone: { type: 'tel', autoComplete: 'tel' },
  email: { type: 'email', autoComplete: 'email' },
}

interface Ending {
  outcome: Outcome
  mistakes?: Mistakes
}

async function send(body: FormData): Promise<Ending> {
  const response = await fetch(SEND_REQUEST_PATH, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(SEND_TIMEOUT),
  })
  // The guard and Cloudflare itself refuse in their own words, without an outcome.
  const { outcome, mistakes } = await response.json<Partial<Reply>>()
  const isExplained = outcome && (outcome !== 'mistakes' || mistakes)
  return isExplained ? { outcome, mistakes } : { outcome: 'unavailable' }
}

interface RequestFormProps {
  telegram?: string
  introduction: ReactNode
  /** Takes the place of the form once the request is sent. */
  thanks: ReactNode
}

export function RequestForm({ telegram, introduction, thanks }: RequestFormProps) {
  const [contactMethod, setContactMethod] = useState<ContactMethod>('telegram')
  const [mistakes, setMistakes] = useState<Mistakes>({})
  const [outcome, setOutcome] = useState<Outcome>()
  const [isSending, setIsSending] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const thanksBlock = useRef<HTMLDivElement>(null)
  const checkBox = useRef<HTMLDivElement>(null)
  const personCheck = useRef<Promise<PersonCheck>>(undefined)
  /** The same for every attempt, so that a repeated one does not become a second request. */
  const requestId = useRef<string>(undefined)

  const isSent = outcome === 'sent'
  useEffect(() => {
    if (!isSent) return
    window.scrollTo(0, 0)
    thanksBlock.current?.focus({ preventScroll: true })
  }, [isSent])

  /** Its script is heavy, so it loads when a person begins to fill in the form. */
  const preparePersonCheck = (): Promise<PersonCheck> => {
    if (!checkBox.current) return Promise.reject(new Error('The form is gone.'))
    personCheck.current ??= createPersonCheck(checkBox.current).catch((error: unknown) => {
      personCheck.current = undefined
      throw error
    })
    return personCheck.current
  }

  const showMistakes = (found: Mistakes) => {
    setMistakes(found)
    const names = new Set(Object.keys(found))
    const first = [...(form.current?.elements ?? [])].find(
      (element) => element instanceof HTMLElement && names.has(element.getAttribute('name') ?? ''),
    )
    if (first instanceof HTMLElement) first.focus()
  }

  const deliver = async (body: FormData): Promise<Ending> => {
    try {
      const { getToken } = await preparePersonCheck()
      body.set(TOKEN_FIELD, await getToken())
    } catch {
      return { outcome: navigator.onLine ? 'notChecked' : 'offline' }
    }
    requestId.current ??= crypto.randomUUID()
    body.set('id', requestId.current)
    // fetch throws a TypeError when it cannot reach the server at all.
    return send(body).catch((error: unknown) => ({
      outcome: error instanceof TypeError ? 'offline' : 'unavailable',
    }))
  }

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return

    const body = new FormData(event.currentTarget)
    const found = findMistakes(body)
    setOutcome(undefined)
    if (hasMistakes(found)) {
      showMistakes(found)
      return
    }

    setMistakes({})
    setIsSending(true)
    const reply = await deliver(body)
    setIsSending(false)
    if (reply.outcome === 'sent')
      void personCheck.current?.then(({ remove }) => {
        remove()
      })
    setOutcome(reply.outcome)
    if (reply.mistakes) showMistakes(reply.mistakes)
  }

  /** A mistake goes away as soon as it is corrected, but a new one waits for the button. */
  const recheck = (event: ChangeEvent<HTMLFormElement>) => {
    const { name } = event.target as unknown as HTMLInputElement
    if (!(name in mistakes)) return
    const found = findMistakes(new FormData(event.currentTarget))
    setMistakes({ ...mistakes, [name]: found[name as keyof Mistakes] })
  }

  if (isSent) {
    return (
      <div ref={thanksBlock} tabIndex={-1} className={styles.columns}>
        {thanks}
      </div>
    )
  }

  const { booking } = ui
  const problem = outcome && outcome !== 'mistakes' ? booking.problems[outcome] : undefined
  const telegramLink = telegram && <a href={telegram}>{ui.contacts.telegram}</a>

  return (
    <div className={styles.columns}>
      {introduction}
      <form
        ref={form}
        noValidate
        className={styles.form}
        onSubmit={(event) => void submit(event)}
        onChange={recheck}
        onFocus={() => void preparePersonCheck().catch(() => undefined)}
      >
        <noscript>
          <p className={styles.problem}>
            {booking.noScript} {telegramLink}
          </p>
        </noscript>
        <Field name="name" label={booking.name} mistake={mistakes.name}>
          <input
            {...described('name', mistakes.name)}
            autoComplete="given-name"
            maxLength={MAX_LENGTH.name}
            required
          />
        </Field>
        <fieldset className={styles.methods}>
          <legend>{booking.contactMethod}</legend>
          {Object.entries(booking.contactMethods).map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="contactMethod"
                value={value}
                checked={value === contactMethod}
                onChange={() => {
                  setContactMethod(value as ContactMethod)
                  setMistakes({ ...mistakes, contact: undefined })
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <Field name="contact" label={booking.contact[contactMethod]} mistake={mistakes.contact}>
          <input
            {...described('contact', mistakes.contact)}
            {...CONTACT_INPUT[contactMethod]}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MAX_LENGTH.contact}
            required
          />
        </Field>
        <Field
          name="preferredTime"
          label={booking.preferredTime}
          hint={booking.preferredTimeHint}
          mistake={mistakes.preferredTime}
        >
          <input
            {...described('preferredTime', mistakes.preferredTime, true)}
            maxLength={MAX_LENGTH.preferredTime}
            required
          />
        </Field>
        <div className={styles.extra}>
          <Field
            name="message"
            label={booking.message}
            hint={booking.messageHint}
            mistake={mistakes.message}
            isOptional
          >
            <textarea
              {...described('message', mistakes.message, true)}
              maxLength={MAX_LENGTH.message}
            />
          </Field>
          <div className={styles.pair}>
            <Field name="age" label={booking.age} mistake={mistakes.age} isOptional>
              <input {...described('age', mistakes.age)} inputMode="numeric" maxLength={3} />
            </Field>
            <Field name="gender" label={booking.gender} isOptional>
              <select {...described('gender')}>
                <option value="">{booking.noGender}</option>
                {Object.entries(booking.genders).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <div className={styles.trap} aria-hidden>
          <input name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
        </div>
        <div className={styles.consent}>
          <input {...described('consent', mistakes.consent)} type="checkbox" required />
          <div>
            <label htmlFor="consent">{typograph(booking.consent)}</label>{' '}
            <a href={pagePaths.privacy} target="_blank">
              {ui.pages.privacy}
            </a>
            <Mistake name="consent">{mistakes.consent}</Mistake>
          </div>
        </div>
        <div>
          <div role="alert" className={problem && styles.problem}>
            {problem && (
              <>
                <p>{typograph(problem)}</p>
                <p>
                  {typograph(booking.problemHint)} {telegramLink}
                </p>
              </>
            )}
          </div>
          <button type="submit" className={button.button} aria-disabled={isSending}>
            {isSending ? booking.sending : booking.send}
          </button>
          <div ref={checkBox} className={styles.check} />
        </div>
      </form>
    </div>
  )
}
