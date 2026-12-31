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
   reads drafts with the rights of that person. Cloudflare Access adds its header where it stands: at the admin panel
   and the API. A page of the site finds the same signed token in the cookie `CF_Authorization`.
4. [PreviewBar.tsx](../src/components/site/PreviewBar.tsx) reminds that it is a draft and leads to what visitors see.

The whole site is shown with its drafts, not only the page that was opened: the pages share prices,
directions and contacts.

### Between the site and the admin panel

The button «Править» on a page of the site leads to its texts in the admin panel, and to the list that the page shows.
[links.ts](../src/lib/admin/links.ts) knows which page is edited where. A direction is known to the site only by its
address, so [a route](../src/app/api/edit-method/route.ts) finds its number. Another one
[finds out](../src/app/api/open-event/route.ts) whether an event has a page. The link «На сайт» at the top of the admin panel
leads the other way, to the page as visitors see it.

Pages are the same ready HTML for everybody and cannot know who is looking. So the admin panel leaves a mark in the
[storage of the browser](../src/lib/admin/editor-mark.ts), and the site shows the button where the mark is. Visitors
send no request for that. Signing out removes the mark.

## Invariants

1. **The cookie of the preview alone opens nothing.** It is the same for everybody and lives until the browser is closed, so every page
   checks the account again. After signing out the same browser gets the published site.
2. **Visitors get static pages.** Without the cookie nothing reads the headers of a request, otherwise Next.js would
   render every page anew.
3. **The route leads only to pages of this site.** Anybody can send an editor a link to it.
4. **The mark of an editor gives no rights.** Anybody can set it, and gets only links to the sign-in.

## Gaps

A draft is saved without checks, and pages count on required fields. `fillGaps` puts «Заголовок» не заполнено in place
of a missing text, date or price, so the editor sees what is left to write. The names come from the labels of the
fields: a new required field needs nothing else. Insertions in the [story of an event](event-pages.md) are filled in the same way.

## Decisions and alternatives

- **A new tab, not Live Preview of Payload.** That shows the site in a frame beside the form. A phone has no
  room for it, and [the site forbids frames](security.md#how-it-works).
- **The button saves by itself.** Otherwise the editor would see the old text and look for a mistake. A draft
  changes nothing for visitors.

## How it is tested

[preview.test.ts](../tests/int/preview.test.ts) covers who sees a draft and gaps on every page,
[preview.spec.ts](../tests/e2e/preview.spec.ts) the button, signing out with the cookie left, and foreign addresses,
[edit-menu.spec.ts](../tests/e2e/edit-menu.spec.ts) the way back.

## How to change it safely

Read content for pages only through `content.ts`. After a change in `getViewer` return a person without checking
the account: the tests must fail.

Last reviewed: 2026-12-31
