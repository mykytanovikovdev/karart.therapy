import { richText } from '@/fields'

import { page } from './page'

export const Rules = page({
  slug: 'rules',
  interfaceName: 'RulesPage',
  label: 'Правила работы',
  description: 'Правила и согласие, которое посетитель может скачать.',
  fields: [
    richText('content', 'Текст', {
      description: 'Из заголовков собирается оглавление страницы.',
    }),
    {
      name: 'consent',
      type: 'upload',
      relationTo: 'documents',
      label: 'Информированное согласие',
      admin: { description: 'PDF, который можно скачать со страницы.' },
    },
  ],
})
