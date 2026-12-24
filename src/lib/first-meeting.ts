import type { Service } from '@/payload-types'

type Price = Pick<Service, 'priceFrom' | 'priceTo' | 'currency'>
type Meeting = Price & Pick<Service, 'duration'>

/** What an editor writes in a text instead of the length and the price of the first meeting. */
const PLACE = '{знакомство}'

export const PLACE_HINT = `Вместо ${PLACE} сайт сам подставит длительность и цену услуги «Встреча-знакомство» из раздела «Услуги и цены».`

export function formatPrice({ priceFrom, priceTo, currency }: Price): string {
  const amount = priceTo ? `${priceFrom}–${priceTo}` : String(priceFrom)
  return currency === 'EUR' ? `€${amount}` : `${amount} лари`
}

/** Without a published service the place is left out together with the sign before it. */
const UNFILLED = new RegExp(`\\s*[:,—–-]?\\s*${PLACE}`, 'g')

export const withFirstMeeting = (text: string, meeting?: Meeting): string =>
  meeting
    ? text.replaceAll(PLACE, `${meeting.duration}, ${formatPrice(meeting)}`)
    : text.replace(UNFILLED, '').trimStart()
