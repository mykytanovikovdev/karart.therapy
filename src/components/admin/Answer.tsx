import { getTranslation, type I18nClient } from '@payloadcms/translations'
import { Button } from '@payloadcms/ui'
import type { Field, ServerFieldBase } from 'payload'
import type { ReactNode } from 'react'

import { ui } from '@/content/ui.ru'
import { contactLink } from '@/lib/requests/contact-link'
import type { VisitorRequest } from '@/payload-types'

import styles from './Answer.module.scss'

const moment = new Intl.DateTimeFormat('ru', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Tbilisi',
})

type AnswerValue = string | number | boolean | null | undefined

/** An empty string when there is no answer. */
function toText(field: Field, value: AnswerValue, i18n: I18nClient): ReactNode {
  if (value === null || value === undefined) return ''

  switch (field.type) {
    case 'select': {
      const option = field.options.find((item) => typeof item === 'object' && item.value === value)
      return typeof option === 'object' ? getTranslation(option.label, i18n) : ''
    }
    case 'checkbox':
      return value ? ui.requests.consentGiven : ''
    case 'date':
      return moment.format(new Date(String(value)))
    default:
      return String(value)
  }
}

/** What nobody can change, like the words of a visitor, reads like a letter: a locked input is pale and looks editable. */
export function Answer({ field, data, i18n }: ServerFieldBase) {
  if (!('name' in field && 'label' in field)) return null
  const text = toText(field, data[field.name] as AnswerValue, i18n)
  if (text === '') return null

  return (
    <dl className={styles.answer}>
      <dt>{field.label && getTranslation(field.label, i18n)}</dt>
      <dd>{text}</dd>
    </dl>
  )
}

export function ContactAnswer(props: ServerFieldBase) {
  const { contactMethod, contact } = props.data as VisitorRequest
  const url = contactLink(contactMethod, contact)

  return (
    <>
      <Answer {...props} />
      {url ? (
        <Button el="anchor" url={url} newTab className={styles.reply}>
          {ui.requests.reply[contactMethod]}
        </Button>
      ) : (
        <p className={styles.reply}>{ui.requests.noReplyButton}</p>
      )}
    </>
  )
}
