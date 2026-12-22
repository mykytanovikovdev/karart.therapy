# Tests

## Purpose

Prove that private data stays private and that the application starts and works as a whole.

## What is covered

| Suite   | Covers                                                                                  |
| ------- | --------------------------------------------------------------------------------------- |
| `unit/` | Every rule of the request guard, session and Access tokens, address grouping            |
| `int/`  | What each role may do with each collection, password policy, uploaded photos            |
| `e2e/`  | The built Worker in the Cloudflare runtime: sign-in, uploading a photo, attacks, Access |

Not covered yet: page revalidation, the contact form and visual appearance. They arrive together
with those features.

## How to run

```bash
pnpm test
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
- Use invented data only.

## What makes tests flaky

- **Parallel files.** Every integration test file starts its own Miniflare on the same SQLite file,
  so files run one at a time.
- **An old build.** E2e tests use whatever is in `.open-next`. Build first.
- **Rate limits.** Sign-in attempts are counted per address. A test that makes many of them sends its
  own `cf-connecting-ip`.
- **Access keys.** The Worker remembers them for an hour, so only one browser project plays Access.

Last reviewed: 2026-12-22
