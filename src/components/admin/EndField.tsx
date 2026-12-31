'use client'

import { DateTimeField, useFormFields } from '@payloadcms/ui'
import type { DateFieldClientComponent } from 'payload'

import { asClockTime } from '@/lib/events/date'

/** Only what comes after the beginning can be chosen as the end. */
export const EndField: DateFieldClientComponent = (props) => {
  const start = useFormFields(([fields]) => fields.startsAt?.value) as string | undefined
  if (!start) return <DateTimeField {...props} />

  const { admin } = props.field
  const beginning = asClockTime(start)
  const settings = admin?.date as { overrides?: object } | undefined
  const date = {
    ...settings,
    minDate: beginning,
    overrides: {
      ...settings?.overrides,
      openToDate: beginning,
      filterTime: (time: Date) => time > beginning,
    },
  }
  const field = { ...props.field, admin: { ...admin, date } } as typeof props.field
  return <DateTimeField {...props} field={field} />
}
