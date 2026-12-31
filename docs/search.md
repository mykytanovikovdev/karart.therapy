# Search engines and links

## Purpose

Search engines find every published page, understand whose site it is, and a link sent in a chat looks like an invitation
instead of a bare address.

## How it works

| What                        | Where                                                      | Comes from                                              |
| --------------------------- | ---------------------------------------------------------- | ------------------------------------------------------- |
| Title, description, picture | [metadata.ts](../src/lib/search/metadata.ts)               | The tab «SEO» of a page, otherwise its heading and lead |
| Facts (JSON-LD)             | [structured-data.ts](../src/lib/search/structured-data.ts) | «Контакты», «Обо мне», settings                         |
| Path to a page (JSON-LD)    | [Breadcrumbs.tsx](../src/components/site/Breadcrumbs.tsx)  | The headings of pages                                   |
| List of pages               | [sitemap.ts](../src/app/sitemap.ts)                        | Everything published                                    |
| Rules for robots            | [robots.ts](../src/app/robots.ts)                          | Code                                                    |
| Icon                        | [icon.svg](../src/app/icon.svg)                            | Code; the PNG and the ICO are made from the SVG         |

The picture for a link is the one from the tab «SEO», then the photo of a direction or the cover of an event, then the
common one from the settings. Photos of other pages are left out: they decorate, and a cup on a shelf does not present
the person. For the same reason the facts about the person name no photo.

The list of pages is a ready file like any page. It reads content by the same functions, so [a
publication](page-cache.md) renews both.

## Invariants

- The list has only pages that answer 200 and want to be found: no drafts, no events that are over, no booking of a single
  event.
- Every address is built from `SERVER_URL`, never from the request. Behind Cloudflare the Worker sees other hosts, too.
- Facts repeat what a visitor sees on the page. [Google may penalize anything
  else](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## Decisions

- **Pages out of search are marked `noindex` and are not closed in `robots.txt`.** A robot that may not open a page never
  sees the mark, and the address can stay in the results.
- **`robots.txt` protects nothing.** The admin panel is closed by [Cloudflare Access and the guard](security.md); the rule
  only saves robots a useless visit.
- **No marks for questions and reviews.** Google [shows
  neither](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) for a site like this one.

## How it is tested

[publishing.spec.ts](../tests/e2e/publishing.spec.ts), [addresses.spec.ts](../tests/e2e/addresses.spec.ts) and
[events.spec.ts](../tests/e2e/events.spec.ts): the list follows a publication, events that are over are not in it, pictures and
icons open, `*.workers.dev` is not indexed.

## How to change it safely

A new kind of page needs its metadata, breadcrumbs and a line in the list. Addresses must not change after the site is
open: every link and every place in the results is tied to them.

Last reviewed: 2026-12-30
