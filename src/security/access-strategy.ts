import type { AuthStrategy, Where } from 'payload'

import { getAccessEmail } from './cloudflare-access'

/** Not a phone in the same network and not another site that is open in the browser. */
function isSameComputer(headers: Headers): boolean {
  const host = headers.get('host') ?? ''
  const origin = headers.get('origin')
  return host.startsWith('localhost:') && (origin === null || origin === `http://${host}`)
}

async function whoIsIt(headers: Headers): Promise<Where | undefined> {
  // The development server has no Cloudflare Access in front of it. A build drops this branch.
  if (process.env.NODE_ENV === 'development' && process.env.REMOTE_BINDINGS !== 'true') {
    return isSameComputer(headers) ? { role: { equals: 'admin' } } : undefined
  }
  const email = await getAccessEmail(headers)
  return email ? { email: { equals: email } } : undefined
}

/** Signs in the person whom Cloudflare Access let in, if there is an account with that email. */
export const accessStrategy: AuthStrategy = {
  name: 'cloudflare-access',
  async authenticate({ headers, payload }) {
    const where = await whoIsIt(headers)
    if (!where) return { user: null }

    const { docs } = await payload.find({
      collection: 'users',
      where,
      depth: 0,
      limit: 1,
      pagination: false,
    })
    const [account] = docs
    return { user: account ? { ...account, collection: 'users' } : null }
  },
}
