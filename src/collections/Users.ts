import type { CollectionConfig, SelectField, TextField } from 'payload'

import { MIN_PASSWORD_LENGTH } from '@/security/limits'

import { adminOrSelf, isAdmin } from './access'

const WEEK = 7 * 24 * 60 * 60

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

const role: SelectField = {
  name: 'role',
  type: 'select',
  label: 'Роль',
  required: true,
  defaultValue: 'editor',
  options: [
    { label: 'Администратор', value: 'admin' },
    { label: 'Редактор', value: 'editor' },
  ],
  access: { update: isAdmin },
  admin: { description: 'Администратор управляет аккаунтами, редактор — только содержимым сайта.' },
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Аккаунт', plural: 'Аккаунты' },
  auth: {
    tokenExpiration: WEEK,
    // The session lives in an httpOnly cookie, so the token is not needed in responses.
    removeTokenFromResponses: true,
    cookies: {
      sameSite: 'Strict',
      secure: process.env.SERVER_URL.startsWith('https:'),
    },
    // Against guessing from many addresses; one address is stopped earlier, by the guard.
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
    hidden: ({ user }) => user.role !== 'admin',
    hideAPIURL: true,
  },
  access: {
    create: isAdmin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: isAdmin,
    unlock: isAdmin,
    admin: ({ req }) => Boolean(req.user),
  },
  fields: [role, password],
}
