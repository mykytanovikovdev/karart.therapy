import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { ui } from '@/content/ui.ru'
import '@/styles/global.scss'

export const metadata: Metadata = {
  title: ui.placeholder.title,
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  )
}
