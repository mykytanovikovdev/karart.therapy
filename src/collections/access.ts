import type { Access, PayloadRequest } from 'payload'

export const anyone: Access = () => true

export const signedIn: Access = ({ req }) => Boolean(req.user)

export const isAdmin = ({ req }: { req: PayloadRequest }): boolean => req.user?.role === 'admin'

export const adminOrSelf: Access = ({ req }) =>
  isAdmin({ req }) || (req.user !== null && { id: { equals: req.user.id } })
