# Preview of drafts

## Purpose

An editor sees a draft on the site itself, on a phone too, before visitors do. The button «Посмотреть на
сайте» stands next to the buttons that save and publish.

## How it works

```
button → saves the draft → /api/preview/on?path=/about → cookie of draft mode → /about
```

1. [PreviewButton.tsx](../src/components/admin/PreviewButton.tsx) saves what is not saved yet and opens the page
   in a new tab.
2. [The route](../src/app/api/preview/[mode]/route.ts) turns on the [draft
   mode](https://nextjs.org/docs/app/guides/draft-mode) of Next.js. In this mode a page is rendered for every
   request and is not stored.
3. `getViewer` in [preview.ts](../src/lib/preview.ts) finds out who asks, and [content.ts](../src/lib/content.ts)
   reads drafts with the rights of that person.
4. [PreviewBar.tsx](../src/components/site/PreviewBar.tsx) reminds that it is a draft and leads to what visitors see.

The whole site is shown with its drafts, not only the page that was opened: the pages share prices,
directions and contacts.

## Invariants

1. **The cookie alone opens nothing.** It is the same for everybody and lives until the browser is closed, so every page
   checks the account again. After signing out the same browser gets the published site.
2. **Visitors get static pages.** Without the cookie nothing reads the headers of a request, otherwise Next.js would
   render every page anew.
3. **The route leads only to pages of this site.** Anybody can send an editor a link to it.

## Gaps

A draft is saved without checks, and pages count on required fields. `fillGaps` puts «Заголовок» не заполнено in place
of a missing text, date or price, so the editor sees what is left to write. The names come from the labels of the
fields: a new required field needs nothing else.

## Decisions and alternatives

- **A new tab, not Live Preview of Payload.** That shows the site in a frame beside the form. A phone has no
  room for it, and [the site forbids frames](security.md#how-it-works).
- **The button saves by itself.** Otherwise the editor would see the old text and look for a mistake. A draft
  changes nothing for visitors.

## How it is tested

[preview.test.ts](../tests/int/preview.test.ts) covers who sees a draft and gaps on every page,
[preview.spec.ts](../tests/e2e/preview.spec.ts) the button, signing out with the cookie left, and foreign addresses.

## How to change it safely

Read content for pages only through `content.ts`. After a change in `getViewer` return a person without checking
the account: the tests must fail.

Last reviewed: 2026-12-28
