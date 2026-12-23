import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata: Metadata = { metadataBase: new URL(process.env.SERVER_URL) }

export const viewport: Viewport = { themeColor: '#fbf9f4' }

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteDocument>{children}</SiteDocument>
}
