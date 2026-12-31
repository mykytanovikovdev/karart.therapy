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
import { booking } from '@/content/booking.ru'
import { pages } from '@/content/navigation.ru'
import { pagePaths } from '@/lib/paths'
import {
  EVENT_FIELD,
  findMistakes,
  hasMistakes,
  MAX_LENGTH,
  TRAP_FIELD,
  type Mistakes,
  type Outcome,
} from '@/lib/requests/form'
import { typograph } from '@/lib/typograph'

import { described, Field, Mistake } from './Field'
import styles from './RequestForm.module.scss'
import { SendingThread } from './SendingThread'
import { useSending } from './use-sending'

type ContactMethod = keyof typeof booking.contactMethods

const CONTACT_INPUT = {
  telegram: { type: 'text', autoComplete: 'off' },
  whatsapp: { type: 'tel', autoComplete: 'tel' },
  phone: { type: 'tel', autoComplete: 'tel' },
  email: { type: 'email', autoComplete: 'email' },
}

/** An event has a time of its own, and what brings a person there is not asked. */
const MeetingQuestions = ({ mistakes }: { mistakes: Mistakes }) => (
  <>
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
  </>
)

interface RequestFormProps {
  telegram?: string
  eventId?: number
  introduction: ReactNode
  /** Takes the place of the form once the request is sent. */
  thanks: ReactNode
}

export function RequestForm({ telegram, eventId, introduction, thanks }: RequestFormProps) {
  const [contactMethod, setContactMethod] = useState<ContactMethod>('telegram')
  const [mistakes, setMistakes] = useState<Mistakes>({})
  const [outcome, setOutcome] = useState<Outcome>()
  const form = useRef<HTMLFormElement>(null)
  const thanksBlock = useRef<HTMLDivElement>(null)
  const checkBox = useRef<HTMLDivElement>(null)
  const problemBlock = useRef<HTMLDivElement>(null)
  const { stage, isTapNeeded, prepare, send } = useSending(checkBox)

  const isSent = outcome === 'sent'
  useEffect(() => {
    if (!isSent) return
    window.scrollTo(0, 0)
    thanksBlock.current?.focus({ preventScroll: true })
  }, [isSent])

  const refusal = outcome === 'sent' || outcome === 'mistakes' ? undefined : outcome
  useEffect(() => {
    if (refusal) problemBlock.current?.focus()
  }, [refusal])

  const showMistakes = (found: Mistakes) => {
    setMistakes(found)
    const names = new Set(Object.keys(found))
    const first = [...(form.current?.elements ?? [])].find(
      (element) => element instanceof HTMLElement && names.has(element.getAttribute('name') ?? ''),
    )
    if (first instanceof HTMLElement) first.focus()
  }

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (stage) return

    const body = new FormData(event.currentTarget)
    const found = findMistakes(body)
    setOutcome(undefined)
    if (hasMistakes(found)) {
      showMistakes(found)
      return
    }

    setMistakes({})
    const reply = await send(body)
    setOutcome(reply.outcome)
    if (reply.mistakes) showMistakes(reply.mistakes)
  }

  /** A mistake goes away as soon as it is corrected, but a new one waits for the button. */
  const recheck = (event: ChangeEvent<HTMLFormElement>) => {
    const { name } = event.target as unknown as HTMLInputElement
    if (!mistakes[name as keyof Mistakes]) return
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

  const telegramLink = telegram && <a href={telegram}>{booking.telegram}</a>

  return (
    <div className={styles.columns}>
      {introduction}
      <form
        ref={form}
        noValidate
        className={styles.form}
        onSubmit={(event) => void submit(event)}
        onChange={recheck}
        onFocus={() => void prepare().catch(() => undefined)}
        data-busy={stage !== undefined}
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
        {eventId && (
          <Field
            name="age"
            label={booking.eventAge}
            // The mistake says the same.
            hint={mistakes.age ? undefined : booking.eventAgeHint}
            mistake={mistakes.age}
          >
            <input
              {...described('age', mistakes.age, !mistakes.age)}
              className={styles.age}
              inputMode="numeric"
              maxLength={3}
              required
            />
          </Field>
        )}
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
                  setMistakes({ ...mistakes, contact: undefined, confirmationEmail: undefined })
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
        <div hidden={contactMethod === 'email'}>
          <Field
            name="confirmationEmail"
            label={booking.confirmationEmail}
            hint={booking.confirmationEmailHint}
            mistake={mistakes.confirmationEmail}
            isOptional
          >
            <input
              {...described('confirmationEmail', mistakes.confirmationEmail, true)}
              {...CONTACT_INPUT.email}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={MAX_LENGTH.confirmationEmail}
            />
          </Field>
        </div>
        {eventId ? (
          <input type="hidden" name={EVENT_FIELD} value={eventId} />
        ) : (
          <MeetingQuestions mistakes={mistakes} />
        )}
        <div className={styles.trap} aria-hidden>
          <input name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
        </div>
        <div className={styles.consent}>
          <input {...described('consent', mistakes.consent)} type="checkbox" required />
          <div>
            <label htmlFor="consent">
              {typograph(eventId ? booking.eventConsent : booking.consent)}
            </label>{' '}
            <a href={pagePaths.privacy} target="_blank">
              {pages.privacy}
            </a>
            <Mistake name="consent">{mistakes.consent}</Mistake>
          </div>
        </div>
        <div>
          <div ref={problemBlock} role="alert" tabIndex={-1} className={refusal && styles.problem}>
            {refusal && (
              <>
                <p>{typograph(booking.problems[refusal])}</p>
                <p>
                  {typograph(booking.problemHint)} {telegramLink}
                </p>
              </>
            )}
          </div>
          <button
            type="submit"
            className={stage ? `${button.button} ${button.quiet}` : button.button}
            aria-disabled={stage !== undefined}
          >
            {stage ? booking.sending : booking.send}
          </button>
          {/* Always here: screen readers announce only what changes inside. */}
          <div role="status">
            {stage && <SendingThread stage={stage} isTapNeeded={isTapNeeded} />}
          </div>
          <div ref={checkBox} className={styles.check} />
        </div>
      </form>
    </div>
  )
}
