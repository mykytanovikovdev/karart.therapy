import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'

export const mainPages = [
  { href: pagePaths.about, label: ui.pages.about },
  { href: pagePaths['methods-page'], label: ui.pages.methods },
  { href: pagePaths['services-page'], label: ui.pages.services },
  { href: pagePaths.prices, label: ui.pages.prices },
  { href: pagePaths['events-page'], label: ui.pages.events },
  { href: pagePaths.contacts, label: ui.pages.contacts },
]

export const footerPages = [
  { href: pagePaths.rules, label: ui.pages.rules },
  { href: pagePaths.privacy, label: ui.pages.privacy },
  { href: pagePaths.prices, label: ui.pages.prices },
  { href: pagePaths.contacts, label: ui.pages.contacts },
]
