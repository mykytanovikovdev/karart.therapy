# Tests

## Purpose

Prove that private data stays private and that the application starts and works as a whole.

## What is covered

| Suite         | Covers                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ |
| `int/` Vitest | Access rules of every collection, for visitors and signed-in editors                       |
| `e2e/`        | The home page, `noindex` on `*.workers.dev`, sign-in, the admin panel, anonymous API calls |

Not covered yet: page revalidation, the contact form and visual appearance. They arrive together
with those features. E2e runs in Node, not in the Workers runtime: use `pnpm preview` for that.

## How to run

```bash
pnpm test:int
pnpm build && pnpm test:e2e
```

Each suite creates its own empty database (`.wrangler/state-int`, `.wrangler/state-e2e`) and applies
all migrations to it, so tests never touch development data and also check the migrations.

## How to add a test

- A new collection needs access tests for reading, creating, updating and deleting without an
  account. Then loosen each rule by hand and make sure a test fails.
- Pass `overrideAccess: false` to the Local API. Without it Payload skips access rules and the test
  proves nothing.
- Use invented data only.

## What makes tests flaky

- **Parallel files.** Every integration test file starts its own Miniflare on the same SQLite file,
  so files run one at a time.
- **An old build.** E2e tests use whatever is in `.next`. Build first.

Last reviewed: 2026-12-22
