export const preview = {
  open: 'Посмотреть на сайте',
  saving: 'Сохраняем черновик…',
  label: 'Просмотр черновика',
  notice: 'Это черновик. Посетители его не видят.',
  leave: 'Что видят посетители',
  gap: (field: string) => `«${field}» не заполнено`,
} as const

/** Ways between the site and the admin panel. */
export const editing = {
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
} as const
