import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { seoPlugin } from '@payloadcms/plugin-seo'
import type { GenerateDescription, GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'

import type { HomePage, Method } from '@/payload-types'

import { pageTitle } from './page-title'
import { methodPath, pagePaths, type PageSlug } from '../paths'

type Page = Partial<Pick<HomePage, 'title' | 'lead'>> & Partial<Pick<Method, 'slug'>>

export const generateTitle: GenerateTitle<Page> = async ({ doc, req }) => {
  const { name } = await req.payload.findGlobal({
    slug: 'site-settings',
    depth: 0,
    select: { name: true },
    req,
  })
  return pageTitle(doc.title, name)
}

const generateDescription: GenerateDescription<Page> = ({ doc }) => doc.lead ?? ''

export const generateURL: GenerateURL<Page> = ({ doc, globalSlug, req }) => {
  const path = globalSlug ? pagePaths[globalSlug as PageSlug] : methodPath(doc.slug ?? '')
  return new URL(path, req.payload.config.serverURL).href
}

export const seo = seoPlugin({
  collections: ['methods'],
  globals: Object.keys(pagePaths),
  interfaceName: 'Meta',
  tabbedUI: true,
  generateTitle,
  generateDescription,
  generateURL,
  fields: () => [
    MetaTitleField({ hasGenerateFn: true, overrides: { label: 'Заголовок для поиска' } }),
    MetaDescriptionField({ hasGenerateFn: true, overrides: { label: 'Описание для поиска' } }),
    MetaImageField({
      relationTo: 'media',
      overrides: {
        label: 'Картинка для ссылки',
        admin: {
          description:
            'Её показывают Telegram и Instagram. Если пусто, у направления возьмётся его фото, у остальных страниц — общая картинка из настроек.',
        },
      },
    }),
    PreviewField({ hasGenerateFn: true, overrides: { label: 'Как это выглядит в поиске' } }),
  ],
})
