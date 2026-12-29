import type { ReactNode } from 'react'

import { getSite } from '@/lib/content'
import { fontVariables } from '@/lib/fonts'
import { getViewer } from '@/lib/preview'
import '@/styles/global.scss'

import { EditMenu } from './EditMenu'
import { Footer } from './Footer'
import { Header } from './Header'
import { PreviewBar } from './PreviewBar'

export async function SiteDocument({ children }: { children: ReactNode }) {
  const [{ settings, contacts }, viewer] = await Promise.all([getSite(), getViewer()])

  return (
    <html lang="ru" className={fontVariables}>
      <body>
        <Header name={settings.name} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer settings={settings} contacts={contacts} />
        <EditMenu />
        {viewer && <PreviewBar />}
      </body>
    </html>
  )
}
