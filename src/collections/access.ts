import type { Access, PayloadRequest } from 'payload'

export const anyone: Access = () => true

export const nobody: Access = () => false

export const signedIn: Access = ({ req }) => Boolean(req.user)

/** Without the condition anyone could read drafts by adding `?draft=true`. */
export const publishedOrSignedIn: Access = ({ req }) =>
  req.user ? true : { _status: { equals: 'published' } }

export const isAdmin = ({ req }: { req: PayloadRequest }): boolean => req.user?.role === 'admin'

export const adminOrSelf: Access = ({ req }) =>
  isAdmin({ req }) || (req.user !== null && { id: { equals: req.user.id } })
