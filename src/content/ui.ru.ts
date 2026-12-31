import { account, permanentPage, dashboard, requests } from './admin.ru'
import { booking } from './booking.ru'
import { preview } from './editing.ru'
import { notifications, letter } from './messages.ru'
import { pages, menu } from './navigation.ru'

/**
 * Interface strings. Texts that the owner edits live in Payload, not here.
 * A client component imports the part that it needs: this object would bring all of them to the browser.
 */
export const ui = {
  account,
  permanentPage,
  dashboard,
  requests,
  booking,
  preview,
  notifications,
  letter,
  pages,
  menu,
  tooManyRequests: 'Слишком много запросов подряд. Подожди минуту и попробуй ещё раз.',
  placeholder: {
    title: 'Сайт скоро откроется',
    text: 'Мы готовим его к запуску.',
  },
  profession: ['Психолог', 'Арт-терапевт'],
  weekdays: {
    Monday: 'Понедельник',
    Tuesday: 'Вторник',
    Wednesday: 'Среда',
    Thursday: 'Четверг',
    Friday: 'Пятница',
    Saturday: 'Суббота',
    Sunday: 'Воскресенье',
  },
  home: {
    aboutArtTherapy: 'Как работает метод и что говорят исследования',
    aboutMethod: (title: string) => `Подробнее: ${title}`,
    nextMethod: (material: string) => `Дальше: ${material.toLowerCase()}`,
    allMethods: 'Все направления',
  },
  about: {
    requests: 'С какими запросами могу помочь',
  },
  services: {
    requests: 'С чем я работаю и с чем нет',
    format: { both: 'очно или онлайн', offline: 'очно', online: 'онлайн' },
    action: {
      introduction: 'Записаться на знакомство',
      therapy: 'Начать со знакомства',
      meeting: 'Смотреть анонсы',
    },
  },
  prices: {
    therapy: 'Терапия',
    meetings: 'Группы и вечеринки',
    payment: 'Оплата и перенос',
  },
  methods: {
    materials: 'Что будет под рукой',
    steps: ['Разговор', 'Творческая работа', 'Снова словами'],
    prices: 'Все цены',
    others: 'Другие направления',
  },
  events: {
    all: 'Все анонсы',
    more: 'Подробнее',
    moreAbout: (title: string) => `Подробнее: ${title}`,
    over: 'Эта встреча уже прошла.',
    invitation: (day: string) => `Приходи ${day}`,
    book: 'Записаться на встречу',
    next: {
      title: 'Новые встречи',
      text: 'Они появляются в анонсах.',
      link: 'Смотреть анонсы',
    },
    price: (amount: number) => `${amount} лари`,
  },
  contacts: {
    write: 'Написать',
    telegramGroup: 'Группа в Telegram',
    map: 'Открыть на карте',
    hours: (opens: string, closes: string) => `с ${opens} до ${closes}`,
    reception: 'Приём',
  },
  contents: 'На этой странице',
  download: (title: string) => `Скачать: ${title} (PDF)`,
  notFound: {
    title: 'Такой страницы нет',
    text: 'Возможно, в адресе опечатка или страницу перенесли.',
    home: 'На главную',
  },
} as const
