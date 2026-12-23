export const pageTitle = (title?: string | null, name?: string | null): string =>
  [title, name].filter(Boolean).join(' — ')
