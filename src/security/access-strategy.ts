import type { AuthStrategy, Payload, TypedUser, Where } from 'payload'

import { getCloudflare } from '@/lib/cloudflare'

import { noteSignIn } from './accounts'
import { getAccessIdentity } from './cloudflare-access'

/** Not a phone in the same network and not another site that is open in the browser. */
function isSameComputer(headers: Headers): boolean {
  const host = headers.get('host') ?? ''
  const origin = headers.get('origin')
  return host.startsWith('localhost:') && (origin === null || origin === `http://${host}`)
}

async function findAccount(payload: Payload, where: Where): Promise<TypedUser | null> {
  const { docs } = await payload.find({
    collection: 'users',
    where,
    depth: 0,
    limit: 1,
    pagination: false,
  })
  const [account] = docs
  return account ? { ...account, collection: 'users' } : null
}

/** Signs in the person whom Cloudflare Access let in, if there is an account with that email. */
export const accessStrategy: AuthStrategy = {
  name: 'cloudflare-access',
  async authenticate({ headers, payload }) {
    // The development server has no Cloudflare Access in front of it. A build drops this branch.
    if (process.env.NODE_ENV === 'development' && process.env.REMOTE_BINDINGS !== 'true') {
      const isAllowed = isSameComputer(headers)
      return { user: isAllowed ? await findAccount(payload, { role: { equals: 'admin' } }) : null }
    }

    const identity = await getAccessIdentity(headers)
    if (!identity) return { user: null }

    const user = await findAccount(payload, { email: { equals: identity.email } })
    if (user && !user.reportedSignIns?.includes(identity.signedInAt.toISOString())) {
      const { env, ctx } = await getCloudflare()
      const note = noteSignIn(env.D1, identity, headers.get('user-agent') ?? '')
      ctx.waitUntil(
        note.catch((error: unknown) => {
          console.error('A sign-in is not noted', error)
        }),
      )
    }
    return { user }
  },
}
