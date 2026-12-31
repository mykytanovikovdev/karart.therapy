export const account = {
  signOut: 'Выйти',
  missing: 'Для этой почты нет аккаунта в админке. Попросите администратора создать его.',
  changeEmail: 'Войти с другой почтой',
} as const

export const published = 'Уже на сайте'

export const permanentPage =
  'Эту страницу убрать нельзя: без неё сайт не работает. Менять её можно свободно.'

export const dashboard = {
  question: 'Что хотите сделать?',
  tasks: {
    event: { title: 'Добавить анонс', hint: 'Группа, вечеринка или другая встреча с датой.' },
    prices: {
      title: 'Изменить цену или услугу',
      hint: 'Откройте услугу и поправьте цену в ней.',
    },
    photo: {
      title: 'Загрузить фото',
      hint: 'Потом выберите его на странице, где есть место для фото.',
    },
    contacts: { title: 'Поменять контакты или часы приёма', hint: 'Адрес, Telegram, Instagram.' },
  },
} as const

export const requests = {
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
} as const

export const focalPoint = {
  label: 'Главное на фото',
  hint: 'Коснитесь самого важного места, например лица. Оно останется в кадре, когда фото обрежется.',
  crops: 'Так фото может обрезаться:',
  position: (x: number, y: number) =>
    `Главное место: ${x}% слева, ${y}% сверху. Меняется касанием или стрелками.`,
} as const
