# Cache of pages

## Purpose

Visitors get ready HTML from R2, and a publication in the admin panel replaces it.
[page-cache.ts](../src/lib/page-cache.ts) wraps the [R2 cache of
OpenNext](https://opennext.js.org/cloudflare/caching) and corrects two things in it.

## How it works

A publication does not delete pages. It writes the time of the publication to D1, and a page that is older
than this is rendered again for the next visitor.

### The age of a page is the start of its rendering

OpenNext takes the time when the page was written to R2. Between reading the database and that moment
somebody can publish a change:

```
visitor    reads the old text ───────────── writes the page
editor                  publishes a new text
```

The page with the old text looks newer than the publication and stays until the next one. The wrapper
remembers when the request began to look for the page and stores that time with it.

One visitor may still get the old page: Next.js gives a render that has already begun to everybody who asks for the
same page meanwhile. It takes a fraction of a second, and the next visit is right, because the shared page
keeps the time when its rendering began.

### Every night the whole site is rendered anew

[worker.ts](../worker.ts) does it so that events that are over leave the site. It also repairs a publication that was
lost: by a failure of D1, or by [going back](deployment.md#going-back) to an earlier version, which
has a cache of its own.

### A new version begins with outdated pages

Every version has a cache of its own, filled by its build. A publication between the build and the moment when the version
goes live renews only the previous one. So [the deploy ends](deployment.md) with marking all pages as outdated, and the
first visitor of each gets it rendered anew.

### Pages that do not exist are not stored

Next.js stores a 404 like any page. There is no end of addresses like `/methods/anything`, and [every write to
R2 is paid for](https://developers.cloudflare.com/r2/pricing/). A deletion is free, so a page that was taken off the site
leaves R2 with the first visit. Otherwise it could be shown again while D1, which knows that it is outdated, does not answer.

## How it is tested

[publishing.spec.ts](../tests/e2e/publishing.spec.ts) publishes while a visitor is opening the page, and asks twice for an
address that does not exist. [page-cache.test.ts](../tests/unit/page-cache.test.ts) covers the wrapper itself.

## How to change it safely

After an update of OpenNext check that both corrections are still needed and still work: replace the wrapper
with the original cache, and the browser tests must fail.

Last reviewed: 2026-12-31
