import { buildDefaultEditorState } from '@payloadcms/richtext-lexical'
import type { Payload, RequiredDataFromCollectionSlug } from 'payload'

import { REQUEST_LIFETIME_DAYS } from '@/lib/delete-expired-requests'

import { heading, insertion, paragraph, story } from './story'

/** 16 by 9 pixels, one color. The site stretches it, so every photo has its place in the layout. */
const picture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAJCAIAAAC0SDtlAAAAFElEQVR42mNYsWEWSYhhVMOg0AAAX0gYMDuLf1oAAAAASUVORK5CYII=',
  'base64',
)
/** One empty page. */
export const pdf = Buffer.from(
  'JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqCjIgMCBvYmo8PC9UeXBlL1Bh' +
    'Z2VzL0NvdW50IDEvS2lkc1szIDAgUl0+PmVuZG9iagozIDAgb2JqPDwvVHlwZS9QYWdlL1BhcmVudCAyIDAgUi9NZWRp' +
    'YUJveFswIDAgOTkgOTldPj5lbmRvYmoKeHJlZgowIDQKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDA5IDAwMDAw' +
    'IG4gCjAwMDAwMDAwNTIgMDAwMDAgbiAKMDAwMDAwMDEwMSAwMDAwMCBuIAp0cmFpbGVyPDwvU2l6ZSA0L1Jvb3QgMSAw' +
    'IFI+PgpzdGFydHhyZWYKMTYyCiUlRU9GCg==',
  'base64',
)

const published = { _status: 'published' } as const
const text = (value: string) => buildDefaultEditorState({ text: value })
const article = (...sections: [title: string, text: string][]) =>
  story(...sections.flatMap(([title, value]) => [heading(title), paragraph(value)]))
const lines = (...items: string[]) => items.join('\n')

const services: RequiredDataFromCollectionSlug<'services'>[] = [
  {
    ...published,
    title: 'Первая встреча',
    kind: 'introduction',
    duration: '1 час',
    format: 'both',
    priceFrom: 10,
    currency: 'EUR',
    summary: 'Знакомимся и решаем, как работать дальше.',
    description: 'Говорим о том, с чем ты приходишь, и о том, как устроена работа.',
    suits: 'Подходит, если ты ещё не решила, с чего начать.',
  },
  {
    ...published,
    title: 'Консультация',
    kind: 'therapy',
    duration: '1,5 часа',
    format: 'online',
    priceFrom: 15,
    currency: 'EUR',
    summary: 'Работа один на один.',
    description: lines('Разговор и творческая работа.', 'Материал выбираешь по ощущению.'),
  },
  {
    ...published,
    title: 'Группа',
    kind: 'meeting',
    duration: '3–4 часа',
    format: 'offline',
    priceFrom: 20,
    priceTo: 30,
    currency: 'GEL',
    summary: 'Встреча на одну тему.',
    description: 'Творческая практика и разговор в небольшой группе.',
  },
]

const method = (
  title: string,
  slug: string,
  theme: RequiredDataFromCollectionSlug<'methods'>['theme'],
  material: string,
  photo: number,
): RequiredDataFromCollectionSlug<'methods'> => ({
  ...published,
  title,
  slug,
  theme,
  material,
  photo,
  lead: `${title}: выдуманное описание для разработки.`,
  materials: 'Бумага, карандаши и всё, что найдётся под рукой.',
  process: 'Выбираешь материал и работаешь с ним столько, сколько хочется.',
})

const DAY = 24 * 60 * 60 * 1000
const inDays = (days: number, hours: number) =>
  new Date(Math.floor(Date.now() / DAY) * DAY + days * DAY + hours * 60 * 60 * 1000).toISOString()

const event = (
  title: string,
  days: number,
  photo: number,
): RequiredDataFromCollectionSlug<'events'> => ({
  ...published,
  title,
  startsAt: inDays(days, 8),
  startsAt_tz: 'Asia/Tbilisi',
  endsAt: inDays(days, 11),
  endsAt_tz: 'Asia/Tbilisi',
  price: 25,
  text: 'Выдуманная встреча для разработки.',
  cover: photo,
  story: story(
    heading('Что будет'),
    paragraph('Рисуем, разговариваем и пьём чай.'),
    insertion('photo', { photo, size: 'large', caption: 'Выдуманный кабинет' }),
    insertion('beside', { photo, text: 'Краски уже на столе.', side: 'left' }),
    insertion('gallery', { photos: [photo, photo] }),
    insertion('columns', { left: 'Утром рисуем.', right: 'Вечером лепим.' }),
    insertion('video', { url: 'https://youtu.be/abcdefghijk', cover: photo }),
    insertion('question', { question: 'Можно опоздать?', answer: 'Можно.' }),
    insertion('divider'),
    paragraph('До встречи!'),
  ),
})

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

const requests: RequiredDataFromCollectionSlug<'requests'>[] = [
  {
    status: 'new',
    name: 'Мария Выдуманная',
    purpose: 'Знакомство',
    contactMethod: 'telegram',
    contact: '@example_name',
    preferredTime: 'По будням после 18:00',
    message: 'Хочу попробовать рисовать и лучше понимать себя.',
    age: 34,
    gender: 'female',
    consent: true,
    createdAt: daysAgo(1),
  },
  {
    status: 'processed',
    name: 'Иван Примеров',
    purpose: 'Будущая встреча, 11 января, понедельник, 12:00–15:00',
    contactMethod: 'phone',
    contact: '+995 555 00 00 00',
    preferredTime: 'В субботу утром',
    consent: true,
    createdAt: daysAgo(5),
  },
  {
    status: 'processed',
    name: 'Старая заявка',
    purpose: 'Знакомство',
    contactMethod: 'email',
    contact: 'old@example.com',
    preferredTime: 'В любой день',
    consent: true,
    createdAt: daysAgo(REQUEST_LIFETIME_DAYS + 1),
  },
]

/** Fills an empty database with an invented practice: every page is complete and published. */
export async function seed(payload: Payload): Promise<void> {
  const upload = async (name: string) => {
    const { id } = await payload.create({
      collection: 'media',
      data: { alt: 'Одноцветный прямоугольник' },
      file: { data: picture, mimetype: 'image/png', name, size: picture.length },
    })
    return id
  }
  const photo = await upload('sample.png')
  const { id: consent } = await payload.create({
    collection: 'documents',
    data: { title: 'Согласие' },
    file: { data: pdf, mimetype: 'application/pdf', name: 'sample.pdf', size: pdf.length },
  })

  // One by one: the order in the list is the order of creation.
  for (const data of services) await payload.create({ collection: 'services', data })
  const methods: number[] = []
  for (const data of [
    method('Рисунок', 'drawing', 'paint', 'Краски', photo),
    method('Лепка', 'clay', 'clay', 'Глина', photo),
    method('Песочница', 'sand', 'sand', 'Песок', photo),
    method('Карты', 'cards', 'cards', 'Карты', photo),
  ]) {
    methods.push((await payload.create({ collection: 'methods', data })).id)
  }
  await payload.create({ collection: 'events', data: event('Будущая встреча', 14, photo) })
  await payload.create({ collection: 'events', data: event('Прошедшая встреча', -14, photo) })

  for (const data of requests) await payload.create({ collection: 'requests', data })

  const closing = { title: 'Познакомимся?', text: 'Оставь контакты, и я напишу.' }
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      name: 'Анна Примерова',
      tagline: 'Психолог. Выдуманный человек.',
      shareImage: await upload('share.png'),
    },
  })
  await payload.updateGlobal({
    slug: 'home',
    data: {
      ...published,
      title: 'Психолог в городе Примерск',
      lead: 'Я Анна Примерова. Этот сайт заполнен выдуманными данными.',
      slogan: 'Разобраться в себе',
      portrait: photo,
      photo,
      photoAbove: photo,
      requests: {
        title: 'С чем приходят',
        items: lines('Хочу перемен', 'Трудно начать новое дело', 'Не понимаю, чего хочу'),
        text: 'Узнаёшь себя? Давай поговорим.',
      },
      artTherapy: {
        title: 'Что такое арт-терапия',
        highlight: 'Разговор, в котором помогают краски и глина.',
        text: 'Слова тоже нужны.',
        noteTitle: 'Уметь рисовать не нужно',
        noteText: 'Важно, что происходит с тобой в процессе.',
      },
      methods: { title: 'Направления', items: methods.slice(0, 3) },
      start: {
        title: 'Как начать',
        steps: lines(
          'Оставь заявку.',
          'Приходи на первую встречу: {знакомство}.',
          'Реши, что дальше.',
        ),
      },
      closing,
    },
  })
  await payload.updateGlobal({
    slug: 'about',
    data: {
      ...published,
      title: 'Обо мне',
      lead: 'Я выдуманный психолог для разработки.',
      photo,
      approach: { title: 'Подход', highlight: 'Главное — бережно.', text: 'Идём в твоём темпе.' },
      education: {
        title: 'Образование',
        groups: [
          { title: 'Училась', items: lines('Университет Примерска', 'Курс арт-терапии') },
          { title: 'Учусь', items: 'Супервизия' },
        ],
      },
      clients: { title: 'С кем работаю', text: 'Со взрослыми.' },
      closing,
    },
  })
  await payload.updateGlobal({
    slug: 'services-page',
    data: {
      ...published,
      title: 'Услуги',
      lead: 'Начинаем с первой встречи.',
      help: { title: 'С чем работаю', items: lines('Самооценка', 'Границы') },
      limits: {
        title: 'С чем не работаю',
        items: 'То, с чем помогает врач',
        text: 'Подскажу, к кому обратиться.',
      },
      closing,
    },
  })
  await payload.updateGlobal({
    slug: 'methods-page',
    data: {
      ...published,
      title: 'Направления арт-терапии',
      lead: 'Выберем вместе.',
      closing,
      meeting: {
        title: 'Как проходит встреча',
        before: 'Начинаем с разговора.',
        after: 'Обсуждаем то, что получилось.',
      },
      note: { title: 'Уметь рисовать не нужно', text: 'Никто не ставит оценок.' },
    },
  })
  await payload.updateGlobal({
    slug: 'prices',
    data: {
      ...published,
      title: 'Цены',
      lead: 'Цены выдуманы.',
      payment: { title: 'Как оплатить', text: text('До встречи или сразу после неё.') },
      faq: {
        title: 'Частые вопросы',
        items: [{ question: 'Можно онлайн?', answer: text('Да, кроме групп.') }],
      },
    },
  })
  await payload.updateGlobal({
    slug: 'events-page',
    data: {
      ...published,
      title: 'Группы и встречи',
      lead: 'Ближайшие даты.',
      empty: { title: 'Пока ничего нет', text: 'Новые даты появятся здесь.' },
      follow: { title: 'Чтобы не пропустить', text: 'Подпишись.' },
    },
  })
  await payload.updateGlobal({
    slug: 'contacts',
    data: {
      ...published,
      title: 'Контакты',
      lead: 'Напиши, где удобно.',
      telegram: 'https://t.me/example',
      telegramGroup: 'https://t.me/+ExampleGroup',
      instagram: 'https://www.instagram.com/example',
      office: {
        title: 'Кабинет',
        city: 'Примерск',
        street: 'Выдуманная улица, 1',
        map: 'https://example.com/map',
        directions: 'Вход со двора.',
        photos: [photo],
      },
      hours: { days: ['Monday', 'Tuesday', 'Friday'], opens: '10:00', closes: '18:00' },
      online: { title: 'Онлайн', text: 'Созваниваемся в удобной программе.' },
    },
  })
  await payload.updateGlobal({
    slug: 'booking',
    data: {
      ...published,
      title: 'Записаться на встречу',
      lead: 'Оставь контакты, и я напишу.',
      meeting: {
        title: '{знакомство}, очно или онлайн.',
        text: 'Знакомимся и решаем, что дальше.',
      },
      thanks: { title: 'Спасибо, заявка у меня', text: 'Отвечу в течение дня.' },
    },
  })
  await payload.updateGlobal({
    slug: 'art-therapy',
    data: {
      ...published,
      title: 'Как работает арт-терапия',
      lead: 'Коротко о методе.',
      about: { title: 'О методе', highlight: 'Это не урок рисования.', text: 'Образ помогает.' },
      reasons: {
        title: 'Почему помогает',
        items: [{ title: 'Бережно', text: 'Слова можно подобрать позже.' }],
      },
      studies: {
        title: 'Исследования',
        text: 'Выдуманный список.',
        items: [
          {
            title: 'Помогает не всегда',
            text: 'Выдуманный обзор выдуманных работ.',
            source: 'Примеров и коллеги, 2026',
            link: 'https://example.com/study',
          },
        ],
      },
      closing,
    },
  })
  await payload.updateGlobal({
    slug: 'rules',
    data: {
      ...published,
      title: 'Правила работы',
      lead: 'Договариваемся заранее.',
      content: article(
        [
          'Конфиденциальность',
          'Всё сказанное остаётся между нами. На встречах с супервизором имён нет.',
        ],
        ['Встречи и оплата', 'Встреча длится 1 час. Стоимость — на странице «Цены».'],
        ['Возраст', 'Работаю со взрослыми от 18 лет.'],
      ),
      consent,
    },
  })
  await payload.updateGlobal({
    slug: 'privacy',
    data: {
      ...published,
      title: 'Политика конфиденциальности',
      lead: 'Какие данные получает сайт.',
      content: text('Имя и способ связи.'),
    },
  })
}
