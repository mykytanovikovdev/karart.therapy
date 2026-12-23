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
  requests: {
    waiting: (count: number) =>
      count === 0 ? 'Новых заявок нет' : `Новые заявки ждут ответа: ${count}`,
    consentGiven: 'Получено',
    noReplyButton:
      'Открыть переписку отсюда не получится: контакт записан не полностью, например номер без кода страны. Скопируйте его и найдите человека вручную.',
    reply: {
      telegram: 'Написать в Telegram',
      whatsapp: 'Написать в WhatsApp',
      phone: 'Позвонить',
      email: 'Написать письмо',
    },
  },
  focalPoint: {
    label: 'Главное на фото',
    hint: 'Коснитесь самого важного места, например лица. Оно останется в кадре, когда фото обрежется.',
    crops: 'Так фото может обрезаться:',
    position: (x: number, y: number) =>
      `Главное место: ${x}% слева, ${y}% сверху. Меняется касанием или стрелками.`,
  },
} as const
