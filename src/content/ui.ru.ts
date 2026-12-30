/** Interface strings. Texts that the owner edits live in Payload, not here. */
export const ui = {
  tooManyRequests: 'Слишком много запросов подряд. Подожди минуту и попробуй ещё раз.',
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
  booking: {
    short: 'Записаться',
    full: 'Записаться на знакомство',
    request: 'Оставить заявку',
    name: 'Как тебя зовут',
    contactMethod: 'Где тебе удобнее общаться',
    contactMethods: {
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
      phone: 'Телефон',
      email: 'Email',
    },
    contact: {
      telegram: 'Твой ник или номер в Telegram',
      whatsapp: 'Твой номер в WhatsApp',
      phone: 'Твой номер телефона',
      email: 'Твой email',
    },
    confirmationEmail: 'Email для подтверждения',
    confirmationEmailHint: 'Пришлю письмо, что заявка дошла.',
    preferredTime: 'Когда тебе удобно встречаться',
    preferredTimeHint: 'Например: по будням после 18:00 или в субботу утром.',
    message: 'Кратко о запросе',
    messageHint:
      'Можно оставить пустым и рассказать при встрече. Пара слов поможет мне понять, смогу ли я помочь, или подсказать другого специалиста.',
    age: 'Возраст',
    eventAge: 'Сколько тебе лет',
    eventAgeHint: 'Мои встречи только для взрослых, от 18 лет.',
    gender: 'Пол',
    genders: { female: 'Женский', male: 'Мужской', other: 'Другой' },
    noGender: 'Не указан',
    optional: 'необязательно',
    consent:
      'Даю согласие на обработку персональных данных, в том числе того, что написано в поле о запросе.',
    eventConsent: 'Даю согласие на обработку персональных данных.',
    send: 'Отправить заявку',
    sending: 'Отправляю…',
    stages: {
      checking: 'Проверяю, что заявку отправляет человек…',
      tap: 'Отметь ниже, что ты человек.',
      sending: 'Отправляю заявку…',
      long: 'Связь медленная, нужно ещё немного времени. Не закрывай страницу.',
      done: 'Готово!',
    },
    home: 'Вернуться на главную',
    /** What an editor reads in a request that is not about an event. */
    introduction: 'Знакомство',
    event: {
      title: 'Записаться на встречу',
      closed: {
        title: 'Запись на эту встречу закрыта',
        text: 'Она уже прошла, или её отменили. Посмотри, что будет дальше.',
        others: 'Смотреть анонсы',
      },
    },
    noScript: 'Чтобы отправить заявку отсюда, нужен JavaScript. Или свяжись со мной напрямую:',
    mistakes: {
      name: 'Напиши, как к тебе обращаться',
      contactMethod: 'Выбери, где тебе удобнее общаться',
      contact: {
        telegram: 'Напиши ник или номер, чтобы я нашла тебя в Telegram',
        whatsapp: 'Напиши номер целиком, чтобы я нашла тебя в WhatsApp',
        phone: 'Напиши номер целиком, чтобы я могла позвонить',
        email: 'Напиши адрес почты полностью, например anna@example.com',
      },
      preferredTime: 'Напиши хотя бы примерно, когда тебе удобно',
      age: 'Напиши возраст числом или оставь поле пустым',
      eventAge: 'Напиши число, например 30',
      minor: 'Я работаю только со взрослыми от 18 лет',
      consent: 'Без согласия я не смогу принять заявку',
      tooLong: (length: number) => `Слишком длинно: здесь помещается до ${length} знаков`,
    },
    problems: {
      tooOften: 'Слишком много попыток подряд. Подожди минуту и отправь ещё раз.',
      notChecked: 'Не получилось проверить, что заявку отправляет человек. Попробуй ещё раз.',
      closed: 'Сегодня форма больше не принимает заявки.',
      eventClosed: 'Запись на эту встречу закрыта: она уже началась, или её отменили.',
      unavailable:
        'Не получилось сохранить заявку: на сайте что-то сломалось. Попробуй ещё раз чуть позже.',
      offline: 'Нет связи с сайтом. Проверь интернет и отправь ещё раз.',
    },
    problemHint: 'Твои ответы остались в форме. Если не получается, свяжись со мной напрямую:',
  },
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
    watch: 'Смотреть видео на YouTube',
    player: 'Видео на YouTube',
    price: (amount: number) => `${amount} лари`,
  },
  contacts: {
    write: 'Написать',
    telegram: 'Написать в Telegram',
    telegramGroup: 'Группа в Telegram',
    map: 'Открыть на карте',
    hours: (opens: string, closes: string) => `с ${opens} до ${closes}`,
    reception: 'Приём',
  },
  photo: {
    open: (alt: string) => `Открыть фото целиком: ${alt}`,
    viewer: 'Просмотр фото',
    loading: 'Фото загружается',
    previous: 'Предыдущее фото',
    next: 'Следующее фото',
    count: (current: number, all: number) => `${current} из ${all}`,
    close: 'Закрыть фото',
  },
  contents: 'На этой странице',
  download: (title: string) => `Скачать: ${title} (PDF)`,
  notFound: {
    title: 'Такой страницы нет',
    text: 'Возможно, в адресе опечатка или страницу перенесли.',
    home: 'На главную',
  },
  failure: {
    title: 'Страница не открылась',
    text: 'Что-то сломалось на сайте, ты тут ни при чём. Попробуй ещё раз.',
    retry: 'Попробовать ещё раз',
  },
  account: {
    signOut: 'Выйти',
    missing: 'Для этой почты нет аккаунта в админке. Попросите администратора создать его.',
    changeEmail: 'Войти с другой почтой',
  },
  preview: {
    open: 'Посмотреть на сайте',
    saving: 'Сохраняем черновик…',
    label: 'Просмотр черновика',
    notice: 'Это черновик. Посетители его не видят.',
    leave: 'Что видят посетители',
    gap: (field: string) => `«${field}» не заполнено`,
  },
  /** Ways between the site and the admin panel. */
  editing: {
    site: 'На сайт',
    edit: 'Править',
    menu: {
      texts: 'Тексты страницы',
      sharedTexts: 'Общие тексты направлений',
      method: 'Это направление',
      methods: 'Направления',
      services: 'Услуги и цены',
      event: 'Этот анонс',
      events: 'Анонсы',
    },
  },
  published: 'Уже на сайте',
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
  /** Messages of the bot in Telegram. */
  notifications: {
    arrived: { one: 'Новая заявка', many: (count: number) => `Новых заявок: ${count}` },
    waiting: {
      one: 'Заявка ждёт ответа больше суток',
      many: (count: number) => `Заявок ждут ответа больше суток: ${count}`,
    },
    details: (name: string, method: string) => `Имя: ${name}\nГде удобнее общаться: ${method}`,
    open: 'Открыть заявку',
    openAll: 'Открыть заявки',
    backup: {
      failed:
        'Ночная копия сайта не сохранилась. Сайт работает, на нём ничего не пропало. ' +
        'Следующая попытка будет через сутки. Если это сообщение придёт снова, покажите его тому, кто делал сайт.',
      kept: (files: number) =>
        `Копия сайта сохраняется каждую ночь, всё в порядке. Фото и документов в ней: ${files}. Такое сообщение приходит раз в месяц.`,
    },
  },
  /** What a visitor gets by email after sending the form. */
  letter: {
    // Seen on a locked phone, so it does not say what the request is about.
    subject: 'Заявка получена',
    title: 'Заявка получена',
    introduction: [
      'Спасибо! Твоя заявка на знакомство дошла. Я скоро свяжусь с тобой, и мы выберем время встречи.',
    ],
    booking: {
      // Goes before the name of the event: phones show the beginning of a letter, too.
      received:
        'Спасибо! Твоя заявка на запись дошла. Я скоро свяжусь с тобой, чтобы её подтвердить.',
      event: 'На что ты записываешься:',
    },
    links: 'Если захочешь написать раньше, меня можно найти здесь:',
    note: 'Это письмо отправил сайт, отвечать на него не нужно. Если заявку отправлял кто-то другой, просто удали письмо. Если помощь нужна срочно, звони 112.',
  },
  focalPoint: {
    label: 'Главное на фото',
    hint: 'Коснитесь самого важного места, например лица. Оно останется в кадре, когда фото обрежется.',
    crops: 'Так фото может обрезаться:',
    position: (x: number, y: number) =>
      `Главное место: ${x}% слева, ${y}% сверху. Меняется касанием или стрелками.`,
  },
} as const
