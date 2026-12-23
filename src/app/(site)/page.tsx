import type { Metadata } from 'next'

import { PageIntro } from '@/components/site/PageIntro'
import { ui } from '@/content/ui.ru'

export const metadata: Metadata = { title: ui.placeholder.title }

export default function HomePage() {
  return <PageIntro title={ui.placeholder.title} lead={ui.placeholder.text} />
}
