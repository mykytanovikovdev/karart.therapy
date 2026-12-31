import type { CollectionConfig } from 'payload'

import { refuseTaken } from '@/fields/refuse-taken'
import { accessStrategy } from '@/security/access-strategy'

import { adminOrSelf, isAdmin } from './access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Аккаунт', plural: 'Аккаунты' },
  auth: { disableLocalStrategy: true, strategies: [accessStrategy] },
  admin: {
    group: 'Настройки',
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'lastSignIn'],
    description: 'Кто может войти в эту админку. О каждом входе приходит сообщение в Telegram.',
    hidden: ({ user }) => user.role !== 'admin',
    hideAPIURL: true,
  },
  access: {
    create: isAdmin,
    read: adminOrSelf,
    update: isAdmin,
    delete: isAdmin,
    admin: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      label: 'Почта Google',
      required: true,
      unique: true,
      hooks: {
        // Phones start a line with a capital letter.
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : undefined),
          refuseTaken,
        ],
      },
    },
    {
      name: 'role',
      type: 'select',
      label: 'Роль',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Администратор', value: 'admin' },
        { label: 'Редактор', value: 'editor' },
      ],
      admin: {
        description: 'Администратор управляет аккаунтами, редактор — только содержимым сайта.',
      },
    },
    {
      name: 'lastSignIn',
      type: 'date',
      label: 'Последний вход',
      // Both are written past Payload: src/security/accounts.ts
      access: { create: () => false, update: () => false },
      admin: {
        components: { Field: '/components/admin/Answer#Answer' },
        date: { displayFormat: 'd MMMM yyyy, HH:mm' },
      },
    },
    {
      name: 'reportedSignIns',
      type: 'text',
      access: { create: () => false, read: () => false, update: () => false },
      admin: { hidden: true },
    },
  ],
}
