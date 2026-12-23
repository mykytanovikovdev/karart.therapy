'use client'

import { useRowLabel } from '@payloadcms/ui'

/** Names a collapsed row of an array by its own text instead of "Вопрос 01". */
export function RowTitle({ field }: { field: string }) {
  const { data } = useRowLabel<Record<string, string | undefined>>()
  return data[field] ?? '…'
}
