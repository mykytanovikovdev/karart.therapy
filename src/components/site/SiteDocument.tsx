import type { ReactNode } from 'react'

import { getSite } from '@/lib/content'
import { fontVariables } from '@/lib/fonts'
import '@/styles/global.scss'

import { Footer } from './Footer'
import { Header } from './Header'

export async function SiteDocument({ children }: { children: ReactNode }) {
  const { settings, contacts } = await getSite()

  return (
    <html lang="ru" className={fontVariables}>
      <body>
        <Header name={settings.name} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer settings={settings} contacts={contacts} />
      </body>
    </html>
  )
}
