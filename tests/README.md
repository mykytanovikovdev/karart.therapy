# Tests

## Purpose

Prove that private data stays private and that the application starts and works as a whole.

## What is covered

| Suite   | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `unit/` | Every rule of the request guard, the limit for invented addresses, Access tokens, the way from `www`, Turnstile, the fields of the form, messages in Telegram, the letter to the visitor, removing metadata from photos, links to YouTube, the way and the pace of the thread, dates of events, the page cache                                                                                                                                                                                                                                               |
| `int/`  | Signing in, what each role may do, drafts and their preview, requests, the address that takes them and messages about them, the nightly copy and the restore, uploaded files, photos in use, mistakes that cannot be published                                                                                                                                                                                                                                                                                                                               |
| `e2e/`  | The built Worker in the Cloudflare runtime: the admin panel of both roles, attacks, Access, the nightly deletion and copy, publishing without a new build, sizes of photos, the home page with its motion, without it and without scripts, the inner pages, events that are over, the page of an event and its video, the preview of drafts, the way from a page to its texts, how much paper a page loads, the request form, the list for search engines, mistakes that hinder a screen reader or a keyboard ([axe](https://github.com/dequelabs/axe-core)) |

Not covered: visual appearance, the contrast of text on paper (axe cannot see a picture under a text) and the real Turnstile, Telegram and Backblaze, which the tests play themselves.

## How to run

```bash
pnpm test
pnpm exec playwright install chromium    # once
pnpm build:worker && pnpm test:e2e
```

On GitHub both run for every pull request, see [ci.yml](../.github/workflows/ci.yml). When a browser test fails
there, its trace is attached to the run as `test-results`.

Each suite creates its own empty database (`.wrangler/state-int`, `.wrangler/state-e2e`) and applies
all migrations to it, so tests never touch development data and also check the migrations.

## How to add a test

- A new collection needs access tests for reading, creating, updating and deleting without an
  account. Then loosen each rule by hand and make sure a test fails.
- Pass `overrideAccess: false` to the Local API. Without it Payload skips access rules and the test
  proves nothing.
- Use invented data only. [scripts/seed/content.ts](../scripts/seed/content.ts) publishes every page, and the
  tests start from it: a new required field has to be added there, too.

## What makes tests flaky

- **Parallel files.** Every integration test file starts its own Miniflare on the same SQLite file,
  so files run one at a time, in no fixed order. A file deletes the accounts and entries that another one could meet.
- **An old build.** E2e tests use whatever is in `.open-next`. Build first.
- **Pages from another database.** A build renders pages from the development database. Before a test reads
  the content of a page, something has to be published: that renews the whole site.
- **The first visit after a publication** may still show the old page, because Next.js opens links in advance and shares
  the render ([page-cache.md](../docs/page-cache.md)). Use `openRenewed` from [site.spec.ts](e2e/site.spec.ts).
- **Signing in.** Browser tests do not go through Google. [outside-services.ts](e2e/outside-services.ts) plays
  Cloudflare Access: it signs tokens for `accessHeaders()` and publishes the keys for the Worker.
- **Limits count by address.** [visitor.ts](e2e/visitor.ts) gives every browser test an address of its own: import `test` from
  there and not from Playwright.

Last reviewed: 2026-12-30
