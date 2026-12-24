/** Interface strings. Texts that the owner edits live in Payload, not here. */
export const ui = {
  placeholder: {
    title: 'Сайт скоро откроется',
    text: 'Мы готовим его к запуску.',
  },
  profession: ['Психолог', 'Арт-терапевт'],
  pages: {
    home: 'Главная',
    about: 'Обо мне',
    methods: 'Направления',
    services: 'Услуги',
    prices: 'Цены',
    events: 'Анонсы',
    contacts: 'Контакты',
    rules: 'Правила работы',
    privacy: 'Политика конфиденциальности',
  },
  menu: { open: 'Меню', close: 'Закрыть', label: 'Основное меню', skip: 'К содержанию' },
  booking: { short: 'Записаться', full: 'Записаться на знакомство' },
  home: {
    aboutArtTherapy: 'Как работает метод и что говорят исследования',
    aboutMethod: (title: string) => `Подробнее: ${title}`,
    nextMethod: (material: string) => `Дальше: ${material.toLowerCase()}`,
    allMethods: 'Все направления',
  },
  contents: 'На этой странице',
  download: (title: string) => `Скачать: ${title} (PDF)`,
  notFound: {
    title: 'Такой страницы нет',
    text: 'Возможно, в адресе опечатка или страницу перенесли.',
    home: 'На главную',
  },
  account: {
    signOut: 'Выйти',
    missing: 'Для этой почты нет аккаунта в админке. Попросите администратора создать его.',
    changeEmail: 'Войти с другой почтой',
  },
  permanentPage: 'Эту страницу убрать нельзя: без неё сайт не работает. Менять её можно свободно.',
  dashboard: {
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
