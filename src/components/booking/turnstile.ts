import { TURNSTILE_ACTION, TURNSTILE_SITE } from '@/lib/requests/turnstile-widget'

interface Api {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  execute: (id: string) => void
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: Api
  }
}

export interface PersonCheck {
  /** Every attempt to send takes a new token, because it works only once. */
  getToken: () => Promise<string>
  remove: () => void
}

interface Token {
  value: string
  receivedAt: number
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TIMEOUT = 20 * 1000
/** Cloudflare accepts it for five minutes. */
const TOKEN_LIFETIME = 4 * 60 * 1000

const loadApi = (): Promise<Api> =>
  new Promise((resolve, reject) => {
    if (window.turnstile) {
      resolve(window.turnstile)
      return
    }
    const script = document.createElement('script')
    const timer = window.setTimeout(() => {
      fail()
    }, TIMEOUT)
    const fail = () => {
      window.clearTimeout(timer)
      script.remove()
      reject(new Error('Turnstile did not load.'))
    }
    script.src = SCRIPT
    script.onerror = fail
    script.onload = () => {
      window.clearTimeout(timer)
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    }
    document.head.appendChild(script)
  })

/**
 * The check takes seconds, so it begins at once, while the person is still writing. Nobody sees it unless
 * Cloudflare wants a tap on a checkbox: `onTapNeeded` tells when.
 */
export async function createPersonCheck(
  container: HTMLElement,
  onTapNeeded: (isNeeded: boolean) => void,
): Promise<PersonCheck> {
  const api = await loadApi()
  let settle: { resolve: (token: Token) => void; reject: (reason: Error) => void } | undefined
  let timer: number | undefined
  const fail = () => {
    settle?.reject(new Error('Turnstile gave no token.'))
    return true
  }

  const id = api.render(container, {
    sitekey: TURNSTILE_SITE,
    action: TURNSTILE_ACTION,
    language: 'ru',
    theme: 'light',
    size: 'flexible',
    appearance: 'interaction-only',
    execution: 'execute',
    // Its hidden input would make the same answers differ on every attempt, see use-sending.ts.
    'response-field': false,
    retry: 'never',
    'refresh-expired': 'manual',
    callback: (value: string) => settle?.resolve({ value, receivedAt: Date.now() }),
    'error-callback': fail,
    'timeout-callback': fail,
    'unsupported-callback': fail,
    // From here on it waits for the person, not for the network.
    'before-interactive-callback': () => {
      window.clearTimeout(timer)
      onTapNeeded(true)
    },
  })

  const ask = () =>
    new Promise<Token>((resolve, reject) => {
      settle = { resolve, reject }
      timer = window.setTimeout(fail, TIMEOUT)
      api.reset(id)
      api.execute(id)
    }).finally(() => {
      window.clearTimeout(timer)
      onTapNeeded(false)
    })

  // A failure here is not the last word: sending asks again.
  const askEarly = () => ask().catch(() => undefined)
  let early: Promise<Token | undefined> | undefined = askEarly()

  return {
    remove: () => {
      api.remove(id)
    },
    getToken: async () => {
      const token = await early
      early = undefined
      const isFresh = token && Date.now() - token.receivedAt < TOKEN_LIFETIME
      return isFresh ? token.value : (await ask()).value
    },
  }
}
