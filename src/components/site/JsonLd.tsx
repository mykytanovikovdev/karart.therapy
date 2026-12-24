/** Facts for search engines, invisible on the page. */
export const JsonLd = ({ data }: { data: object }) => (
  <script
    type="application/ld+json"
    // An escaped "<" cannot close the script from inside a text.
    dangerouslySetInnerHTML={{
      __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll(
        '<',
        '\\u003c',
      ),
    }}
  />
)
