# Pages of events

## Purpose

An event may be told about in two lines or in a long story with photos and a video. The therapist writes it herself in the
admin panel, without a developer, and cannot break the layout.

## How it works

```
/events (list) → /events/12 (story) → /booking/12 (form)
```

- [Events.ts](../src/collections/Events.ts) has the facts, a short text, a cover and the story. The facts and the short text
  make the first screen and the invitation at the end, so they are the same on every page.
- [story.ts](../src/collections/story.ts) is one editor with a toolbar: text, headings, lists, and insertions such as a photo,
  a photo beside a text, several photos, a video, two columns, a question and a line between parts.
- [Article.tsx](../src/components/event/Article.tsx) shows it as one column. She chooses what a text is, and the site how it looks.
- An event without a story has no page: the list shows no link, and the address answers 404
  ([story.ts](../src/lib/events/story.ts)).
- When an event is over, it leaves the list at night. Its page stays with a note and is closed for search engines.

### Video

The link to YouTube is checked by [youtube.ts](../src/lib/events/youtube.ts), which takes only the identifier from it. A page shows
its own cover. The player loads from `youtube-nocookie.com` after a tap on it, and without scripts the cover is a plain link.

### Photos

Photos of a gallery and the cover are cropped, so [a tap](../src/components/photo/PhotoLink.tsx) shows them whole in
[a dialog](../src/components/photo/PhotoDialog.tsx). The large picture loads only then. Until it arrives, its place is taken by the smaller one
that the page has already, or by [a running thread](../src/components/photo/ThreadLoader.tsx) when there is none. The photos of one gallery lie
in a row that is scrolled sideways, so a finger leafs through them without a script. Two fingers enlarge a photo by the
means of the browser. While it is enlarged, the row does not scroll: otherwise a finger would leaf instead of moving the photo.

## Invariants

1. **Nothing goes to YouTube before a tap.** Otherwise it would learn about every visitor of the site of a therapist.
2. **A frame gets an address made from the identifier,** never the link itself. The policy in
   [headers.ts](../src/security/headers.ts) allows frames of only two hosts.
3. **A photo inside a story counts as used** and [cannot be deleted](images.md).
4. **One event has one address.** `/events/012` answers 404: every new address would be rendered and stored.

## Decisions and alternatives

- **One editor, not a list of blocks.** A list of blocks makes a person assemble a page. Most stories are a text with a
  photo or two, and everybody knows how to type a text.
- **A number in the address, not the title.** The title may change after the link was sent to people.
- **Insertions live in the JSON of the text.** They need no tables, so a new one needs no migration. An insertion that is
  already used cannot be renamed or removed: old stories would lose it.
- **YouTube, not files of our own.** Video needs several sizes and formats, and YouTube prepares them.

## Pitfalls

- Payload names the wrong fields of an insertion in English. `isStory` in [story.ts](../src/collections/story.ts) translates.
- Payload inserts nothing while an insertion is chosen instead of a place in the text.
  [InsertAfterChosen.tsx](../src/components/admin/InsertAfterChosen.tsx) moves the place after it.
- An insertion goes to the server and back before it becomes a part of the text, and after a refusal Payload turns the
  button of publication off. [use-settling.ts](../src/components/admin/use-settling.ts) and
  [PublishedButton.tsx](../src/components/admin/PublishedButton.tsx) correct that.
- The editor puts its own translations over those of the config, so [payload.config.ts](../src/payload.config.ts) adds ours last.

- The generator of migrations forgets `ON DELETE` of a new relation. Without it an old version keeps its photo from being
  deleted, and the editor gets an error of the database.

## How to add an insertion

1. Describe its fields in [story.ts](../src/collections/story.ts) and run `pnpm generate`.
2. Draw it in [Article.tsx](../src/components/event/Article.tsx).
3. Add it to the story in [the seed](../scripts/seed/content.ts), which the browser tests open.

Gaps in a draft and the protection of photos need nothing: they read the same fields.

## How it is tested

[content.test.ts](../tests/int/content.test.ts) covers mistakes in insertions and photos in use,
[preview.test.ts](../tests/int/preview.test.ts) who sees a draft, [youtube.test.ts](../tests/unit/youtube.test.ts) links,
[events.spec.ts](../tests/e2e/events.spec.ts) the page, its photos and video, and addresses that must not open,
[admin.spec.ts](../tests/e2e/admin.spec.ts) writing a story. Enlarging with two fingers has no test: check it on a phone after
a change in the dialog.

Last reviewed: 2026-12-29
