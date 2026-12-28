import { TURNSTILE_ACTION, TURNSTILE_SITE } from '@/lib/turnstile-widget'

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
  /** A token works once and for five minutes, so every attempt to send takes a new one. */
  getToken: () => Promise<string>
  remove: () => void
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TIMEOUT = 20 * 1000

const loadApi = (): Promise<Api> =>
  new Promise((resolve, reject) => {
    if (window.turnstile) {
      resolve(window.turnstile)
      return
    }
    const script = document.createElement('script')
    const fail = () => {
      script.remove()
      reject(new Error('Turnstile did not load.'))
    }
    script.src = SCRIPT
    script.onerror = fail
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    }
    document.head.appendChild(script)
  })

/** Nobody sees it unless Cloudflare wants the person to press a checkbox. */
export async function createPersonCheck(container: HTMLElement): Promise<PersonCheck> {
  const api = await loadApi()
  let settle: { resolve: (token: string) => void; reject: (reason: Error) => void } | undefined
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
    retry: 'never',
    callback: (token: string) => settle?.resolve(token),
    'error-callback': fail,
    'timeout-callback': fail,
    'unsupported-callback': fail,
    // From here on it waits for the person, not for the network.
    'before-interactive-callback': () => {
      window.clearTimeout(timer)
    },
  })

  return {
    remove: () => {
      api.remove(id)
    },
    getToken: () =>
      new Promise<string>((resolve, reject) => {
        settle = { resolve, reject }
        timer = window.setTimeout(fail, TIMEOUT)
        api.reset(id)
        api.execute(id)
      }).finally(() => {
        window.clearTimeout(timer)
      }),
  }
}
