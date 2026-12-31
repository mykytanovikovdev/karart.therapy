import { useEffect, useRef, useState, type RefObject } from 'react'

import { SEND_REQUEST_PATH } from '@/lib/paths'
import { TOKEN_FIELD, type Mistakes, type Outcome, type Reply } from '@/lib/requests/form'

import { createPersonCheck, type PersonCheck } from './turnstile'

/** What the visitor waits for. */
export type Stage = 'checking' | 'sending' | 'done'

interface Ending {
  outcome: Outcome
  mistakes?: Mistakes
}

const SEND_TIMEOUT = 20 * 1000
/** The thread needs this time to reach the end, see SendingThread.tsx. */
const DONE_PAUSE = 600

async function post(body: FormData): Promise<Ending> {
  const response = await fetch(SEND_REQUEST_PATH, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(SEND_TIMEOUT),
  })
  // The guard and Cloudflare itself refuse in their own words, without an outcome.
  const { outcome, mistakes } = await response.json<Partial<Reply>>()
  const isExplained = outcome && (outcome !== 'mistakes' || mistakes)
  return isExplained ? { outcome, mistakes } : { outcome: 'unavailable' }
}

const ignore = () => undefined

const pause = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration))

/** Sends the form after Cloudflare has checked that a person fills it in. */
export function useSending(checkBox: RefObject<HTMLDivElement | null>) {
  const [stage, setStage] = useState<Stage>()
  const [isTapNeeded, setIsTapNeeded] = useState(false)
  const personCheck = useRef<Promise<PersonCheck>>(undefined)
  /** The same answers keep their number, so that a repeated attempt does not become a second request. */
  const attempt = useRef<{ answers: string; id: string }>(undefined)

  /** Also when the person leaves without sending: the check would go on for a form that is gone. */
  const stopChecking = () => {
    const check = personCheck.current
    personCheck.current = undefined
    void check?.then(({ remove }) => {
      remove()
    }, ignore)
  }
  useEffect(() => stopChecking, [])

  /** Its script is heavy, so it loads when a person begins to fill in the form. */
  const prepare = (): Promise<PersonCheck> => {
    if (!checkBox.current) return Promise.reject(new Error('The form is gone.'))
    personCheck.current ??= createPersonCheck(checkBox.current, setIsTapNeeded).catch(
      (error: unknown) => {
        personCheck.current = undefined
        throw error
      },
    )
    return personCheck.current
  }

  const deliver = async (body: FormData): Promise<Ending> => {
    setStage('checking')
    const answers = JSON.stringify([...body])
    if (attempt.current?.answers !== answers) {
      attempt.current = { answers, id: crypto.randomUUID() }
    }
    body.set('id', attempt.current.id)
    try {
      const { getToken } = await prepare()
      body.set(TOKEN_FIELD, await getToken())
    } catch {
      return { outcome: navigator.onLine ? 'notChecked' : 'offline' }
    }

    setStage('sending')
    // fetch throws a TypeError when it cannot reach the server at all.
    return post(body).catch((error: unknown) => ({
      outcome: error instanceof TypeError ? 'offline' : 'unavailable',
    }))
  }

  const send = async (body: FormData): Promise<Ending> => {
    const ending = await deliver(body)
    if (ending.outcome === 'sent') {
      setStage('done')
      await pause(DONE_PAUSE)
      stopChecking()
    } else {
      setStage(undefined)
    }
    return ending
  }

  return { stage, isTapNeeded, prepare, send }
}
