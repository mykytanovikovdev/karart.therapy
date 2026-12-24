import { seoPlugin } from '@payloadcms/plugin-seo'
import { en } from '@payloadcms/translations/languages/en'
import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { seoWording, wording } from '@/content/payload.ru'

const placeholders = (text: string | undefined) => text?.match(/\{\{\w+\}\}|<\d>/g)?.sort() ?? []

/** An update of Payload can rename a string, and then the correction silently stops working. */
describe.each(Object.entries(wording))('corrected strings of Payload, %s', (group, strings) => {
  it.each(Object.entries(strings))('%s replaces an existing one', (key, text) => {
    const originals = en.translations[group as keyof typeof wording] as Record<string, string>
    expect(originals).toHaveProperty(key)
    expect(placeholders(text)).toEqual(placeholders(originals[key]))
  })
})

it.each(Object.entries(seoWording))('corrected string about search, %s', (key, text) => {
  const { i18n } = seoPlugin({})({} as Config)
  const { en: english } = i18n?.translations as Record<string, Record<string, object>>
  const originals = english?.['plugin-seo'] as Record<string, string>
  expect(originals).toHaveProperty(key)
  expect(placeholders(text)).toEqual(placeholders(originals[key]))
})
