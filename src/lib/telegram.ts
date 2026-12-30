const API_URL = 'https://api.telegram.org'
const TIMEOUT = 5 * 1000

export interface Message {
  text: string
  /** A part of the text typed by a stranger. As code, it cannot become a link. */
  quote?: string
  button?: { text: string; url: string }
}

/** Copies of the site on a computer have no bot. */
export const hasBot = () => Boolean(process.env.TELEGRAM_BOT_TOKEN)

/** Whether Telegram has taken the message. */
export async function sendMessage({ text, quote, button }: Message): Promise<boolean> {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_API_URL = API_URL } = process.env
  const entities = quote
    ? [{ type: 'code', offset: text.indexOf(quote), length: quote.length }]
    : undefined

  try {
    const response = await fetch(`${TELEGRAM_API_URL}/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        entities,
        link_preview_options: { is_disabled: true },
        reply_markup: button && { inline_keyboard: [[button]] },
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    })
    if (!response.ok) console.error('Telegram refused a message', response.status)
    return response.ok
  } catch (error) {
    // Only the kind of the error: its text may repeat the address, and the token is a part of it.
    console.error('Telegram does not answer', error instanceof Error ? error.name : '')
    return false
  }
}
