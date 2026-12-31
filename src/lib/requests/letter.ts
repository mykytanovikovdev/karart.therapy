import { ui } from '../../content/ui.ru'
import type { ContactsPage, EventItem, SiteSettings } from '../../payload-types'

import { formatEventDate } from '../events/booking'
import { typograph } from '../typograph'

export type BookedEvent = Pick<EventItem, 'title' | 'startsAt' | 'endsAt'>

interface Facts {
  sender: SiteSettings['name']
  /** Nothing until the page «Контакты» is published. */
  contacts?: Pick<ContactsPage, 'telegram' | 'instagram'>
  /** Without it the request is about the first meeting. */
  event?: BookedEvent
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`)
const toHtml = (text: string) => escape(typograph(text))

const TEXT = "font:17px/1.6 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;margin:0 0 20px"
const QUIET =
  "font:14px/1.6 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#5c6059;margin:0"
const TITLE = 'font:400 32px/1.15 Georgia,serif;margin:0 0 28px'
const THREAD = 'height:2px;background:#b3263e;margin:32px 0 20px'

/** Has nothing that the visitor typed: anybody can enter the address of another person, see docs/letter.md. */
export function writeLetter({ sender, contacts, event }: Facts) {
  const { subject, title, introduction, booking, links, note } = ui.letter
  const news = event
    ? [booking.received, `${booking.event}\n${event.title}\n${formatEventDate(event)}`]
    : introduction
  const messengers = contacts
    ? [
        { name: 'Telegram', url: contacts.telegram },
        { name: 'Instagram', url: contacts.instagram },
      ]
    : []
  const hasLinks = messengers.length > 0

  const text = [
    title,
    ...news,
    ...(hasLinks
      ? [[links, ...messengers.map(({ name, url }) => `${name}: ${url}`)].join('\n')]
      : []),
    sender,
    note,
  ].join('\n\n')

  const anchors = messengers.map(
    ({ name, url }) => `<a href="${escape(url)}" style="color:#28332c">${name}</a>`,
  )
  const html = `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${toHtml(subject)}</title></head>
<body style="margin:0;background:#fbf9f4">
<div style="max-width:520px;margin:0 auto;padding:40px 24px;color:#28332c">
<h1 style="${TITLE}">${toHtml(title)}</h1>
${news.map((part) => `<p style="${TEXT}">${toHtml(part).replaceAll('\n', '<br>')}</p>`).join('\n')}
${hasLinks ? `<p style="${TEXT}">${toHtml(links)}<br>${anchors.join(', ')}</p>` : ''}
<p style="${TEXT}">${escape(sender)}</p>
<div style="${THREAD}"></div>
<p style="${QUIET}">${toHtml(note)}</p>
</div>
</body>
</html>`

  return { subject, text, html }
}
