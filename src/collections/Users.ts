import type { CollectionConfig, TextField } from 'payload'

import { MIN_PASSWORD_LENGTH } from '@/security/limits'

import { signedIn } from './access'

/** Overrides the rule of Payload, which accepts three characters. Only the hash is ever stored. */
const password: TextField = {
  name: 'password',
  type: 'text',
  virtual: true,
  admin: { hidden: true },
  access: { read: () => false },
  validate: (value: unknown) =>
    // Undefined means that the password is not being changed.
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.length >= MIN_PASSWORD_LENGTH) ||
    `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов.`,
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    // The session lives in an httpOnly cookie, so the token is not needed in responses.
    removeTokenFromResponses: true,
    cookies: {
      sameSite: 'Strict',
      secure: process.env.SERVER_URL?.startsWith('https://') ?? true,
    },
    // Against guessing from many addresses; one address is stopped earlier, by the guard.
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
  },
  admin: { useAsTitle: 'email' },
  access: {
    create: signedIn,
    read: signedIn,
    update: signedIn,
    delete: signedIn,
    unlock: signedIn,
    admin: ({ req }) => Boolean(req.user),
  },
  fields: [password],
}
