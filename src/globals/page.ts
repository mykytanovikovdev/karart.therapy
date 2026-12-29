import type { Field, GlobalConfig } from 'payload'

import { publishedOrSignedIn, signedIn } from '@/collections/access'
import { line, paragraphs } from '@/fields'
import { previewButton, PUBLISH_BUTTON } from '@/components/admin/document-buttons'
import { pagePaths, type PageSlug } from '@/lib/paths'

interface Page {
  slug: PageSlug
  interfaceName: string
  label: string
  /** Where it is on the site and what is edited elsewhere. */
  description: string
  /** The site cannot do without it, so there is no button that takes it off. */
  isPermanent?: boolean
  fields: Field[]
}

/** One page of the site. The order of its sections is fixed by the design, only the content changes. */
export const page = ({
  slug,
  interfaceName,
  label,
  description,
  isPermanent,
  fields,
}: Page): GlobalConfig => ({
  slug,
  label,
  typescript: { interface: interfaceName },
  admin: {
    group: 'Сайт',
    description,
    hideAPIURL: true,
    components: {
      elements: {
        beforeDocumentControls: [previewButton(pagePaths[slug])],
        PublishButton: PUBLISH_BUTTON,
        UnpublishButton: isPermanent ? '/components/admin/PermanentPage#PermanentPage' : undefined,
      },
    },
  },
  access: { read: publishedOrSignedIn, readVersions: signedIn, update: signedIn },
  versions: { max: 20, drafts: true },
  fields: [line('title', 'Заголовок страницы'), paragraphs('lead', 'Вступление'), ...fields],
})
