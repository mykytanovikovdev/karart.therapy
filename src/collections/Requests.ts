import type { CheckboxFieldValidation, CollectionConfig, Field } from 'payload'

import { ui } from '@/content/ui.ru'
import { REQUEST_LIFETIME_DAYS } from '@/lib/delete-expired-requests'

import { ADULT_AGE, MAX_AGE, MAX_LENGTH } from '@/lib/request-form'

import { nobody, signedIn } from './access'

/** What a visitor has written stays as it was sent. */
const sent = <T extends Field>(field: T, component = 'Answer'): T => ({
  ...field,
  access: { update: () => false },
  admin: { ...field.admin, components: { Field: `/components/admin/Answer#${component}` } },
})

/** When the bot wrote about the request, see src/lib/notifications.ts. */
const mark = (name: string): Field => ({
  name,
  type: 'date',
  index: name === 'notifiedAt',
  access: { update: () => false },
  admin: { hidden: true },
})

const isGiven: CheckboxFieldValidation = (value) =>
  value === true || 'Без согласия заявку сохранять нельзя.'

export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Заявка', plural: 'Заявки' },
  typescript: { interface: 'VisitorRequest' },
  defaultSort: ['status', '-createdAt'],
  disableBulkEdit: true,
  admin: {
    group: 'Посетители',
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'purpose', 'createdAt'],
    description:
      'Сюда приходят заявки из формы на сайте. Когда ответите человеку, отметьте заявку обработанной и сохраните. ' +
      'Кто оставил email, получает от сайта письмо, что заявка дошла. ' +
      'Чтобы удалить несколько заявок сразу, отметьте их галочками. ' +
      `Через ${REQUEST_LIFETIME_DAYS} дней после отправки заявка удаляется сама.`,
    hideAPIURL: true,
    // Only what is on the screen can be selected, see docs/request-form.md.
    pagination: { defaultLimit: 50, limits: [50] },
  },
  // Only the server creates requests, through the Local API.
  access: { create: nobody, read: signedIn, update: signedIn, delete: signedIn },
  fields: [
    // A number would go to the next visitor after the last request is deleted, with every link to it.
    { name: 'id', type: 'text', defaultValue: () => crypto.randomUUID(), admin: { hidden: true } },
    {
      name: 'status',
      type: 'radio',
      label: 'Статус',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'Новая', value: 'new' },
        { label: 'Обработана', value: 'processed' },
      ],
    },
    sent({ name: 'name', type: 'text', label: 'Имя', required: true, maxLength: MAX_LENGTH.name }),
    // A text, not a relation: the date that a person agreed to stays when the event changes or is deleted.
    sent({
      name: 'purpose',
      type: 'text',
      label: 'На что записывается',
      required: true,
      defaultValue: ui.booking.introduction,
    }),
    sent({
      name: 'contactMethod',
      type: 'select',
      label: 'Где удобнее общаться',
      required: true,
      options: [
        { label: 'Telegram', value: 'telegram' },
        { label: 'WhatsApp', value: 'whatsapp' },
        { label: 'Телефон', value: 'phone' },
        { label: 'Email', value: 'email' },
      ],
    }),
    sent(
      {
        name: 'contact',
        type: 'text',
        label: 'Контакт',
        required: true,
        maxLength: MAX_LENGTH.contact,
      },
      'ContactAnswer',
    ),
    sent({
      name: 'confirmationEmail',
      type: 'text',
      label: 'Email для подтверждения',
      maxLength: MAX_LENGTH.confirmationEmail,
    }),
    sent({
      name: 'preferredTime',
      type: 'text',
      label: 'Когда удобно встречаться',
      maxLength: MAX_LENGTH.preferredTime,
    }),
    sent({
      name: 'message',
      type: 'textarea',
      label: 'Кратко о запросе',
      maxLength: MAX_LENGTH.message,
    }),
    sent({ name: 'age', type: 'number', label: 'Возраст', min: ADULT_AGE, max: MAX_AGE }),
    sent({
      name: 'gender',
      type: 'select',
      label: 'Пол',
      options: [
        { label: 'Женский', value: 'female' },
        { label: 'Мужской', value: 'male' },
        { label: 'Другой', value: 'other' },
      ],
    }),
    sent({
      name: 'consent',
      type: 'checkbox',
      label: 'Согласие на обработку персональных данных',
      required: true,
      validate: isGiven,
    }),
    sent({ name: 'createdAt', type: 'date', label: 'Когда пришла', index: true }),
    // For the limit of a day, and removed after it: see src/lib/delete-expired-requests.ts.
    {
      name: 'sender',
      type: 'text',
      index: true,
      access: { read: () => false, update: () => false },
      admin: { hidden: true },
    },
    mark('notifiedAt'),
    mark('remindedAt'),
  ],
}
