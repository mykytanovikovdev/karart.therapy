/** Interface strings. Texts that the owner edits live in Payload, not here. */
export const ui = {
  placeholder: {
    title: 'Сайт скоро откроется',
    text: 'Мы готовим его к запуску.',
  },
  account: {
    signOut: 'Выйти',
    missing: 'Для этой почты нет аккаунта в админке. Попросите администратора создать его.',
    changeEmail: 'Войти с другой почтой',
  },
  focalPoint: {
    label: 'Главное на фото',
    hint: 'Коснитесь самого важного места, например лица. Оно останется в кадре, когда фото обрежется.',
    crops: 'Так фото может обрезаться:',
    position: (x: number, y: number) =>
      `Главное место: ${x}% слева, ${y}% сверху. Меняется касанием или стрелками.`,
  },
} as const
