import type { GlobalConfig } from 'payload'

import { anyone, signedIn } from '@/collections/access'
import { line, photo } from '@/fields'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Общее для всего сайта',
  typescript: { interface: 'SiteSettings' },
  admin: {
    group: 'Настройки',
    description:
      'Имя и подпись на каждой странице, картинка для ссылок на сайт. После «Сохранить» изменения сразу видны на сайте.',
    hideAPIURL: true,
  },
  access: { read: anyone, update: signedIn },
  fields: [
    line('name', 'Имя', {
      description:
        'В шапке, внизу страниц, в результатах поиска и в письме тому, кто оставил заявку.',
    }),
    line('tagline', 'Подпись под именем', { description: 'Внизу каждой страницы.' }),
    photo('shareImage', 'Картинка для ссылок', {
      required: false,
      description:
        'Её показывают Telegram и Instagram рядом со ссылкой на любую страницу, кроме направлений и анонсов: у них свои фото. Лучше горизонтальная, 1200×630.',
    }),
  ],
}
