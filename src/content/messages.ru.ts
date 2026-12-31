/** Messages of the bot in Telegram. */
export const notifications = {
  arrived: { one: 'Новая заявка', many: (count: number) => `Новых заявок: ${count}` },
  waiting: {
    one: 'Заявка ждёт ответа больше суток',
    many: (count: number) => `Заявок ждут ответа больше суток: ${count}`,
  },
  details: (name: string, method: string) => `Имя: ${name}\nГде удобнее общаться: ${method}`,
  open: 'Открыть заявку',
  openAll: 'Открыть заявки',
  signIn: {
    text: (email: string, device: string, country: string) =>
      `Вход в админку сайта: ${email}\nУстройство: ${device}\nСтрана: ${country}\n\n` +
      'Если это были не вы и не тот, кому вы дали доступ, сразу напишите тому, кто делал сайт: ' +
      'он закроет этот вход. Потом смените пароль этой почты Google.',
    unknown: 'не удалось определить',
  },
  backup: {
    failed:
      'Ночная копия сайта не сохранилась. Сайт работает, на нём ничего не пропало. ' +
      'Следующая попытка будет через сутки. Если это сообщение придёт снова, покажите его тому, кто делал сайт.',
    kept: (files: number) =>
      `Копия сайта сохраняется каждую ночь, всё в порядке. Фото и документов в ней: ${files}. Такое сообщение приходит раз в месяц.`,
  },
} as const

/** What a visitor gets by email after sending the form. */
export const letter = {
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
} as const
