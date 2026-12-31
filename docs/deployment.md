# Deployment

## Purpose

How a change gets from a pull request to the live site, how to go back, and how to work with live
data without breaking it.

## How it works

```
pull request → GitHub Actions: checks, secrets, audit → merge to main
            → Cloudflare Workers Builds: pnpm run deploy → live site
```

`pnpm run deploy` ([scripts/deploy.mjs](../scripts/deploy.mjs)) does five things and stops at the first failure:

1. Prints the [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) bookmark of the database, the point to return to.
2. Applies new migrations to the live database.
3. Builds the site. Pages are rendered from live content.
4. Uploads the Worker, its static files and the rendered pages. Until then the previous version serves visitors.
5. Marks the pages as outdated ([renew-pages.mjs](../scripts/renew-pages.mjs)). Something may have been published after
   step 3 had read the database, and only the previous version knows about it.

## Checks on GitHub

| Job     | What it does                                                     | When                       |
| ------- | ---------------------------------------------------------------- | -------------------------- |
| Code    | `pnpm check:code`: format, types, linters, licences, unused code | Pull requests and `main`   |
| Site    | Tests, the Worker build and browser tests on it                  | Pull requests and `main`   |
| Secrets | gitleaks over the whole history                                  | Pull requests and `main`   |
| Audit   | Known vulnerabilities of high severity in the dependencies       | The same, and every Monday |

A change of documents alone skips Code and Site.

The workflow is [ci.yml](../.github/workflows/ci.yml). It has read-only access to the repository and
uses no secrets, so a pull request from a fork has nothing to steal. Actions are pinned by commit.

## Settings in Cloudflare

| Where                                        | Value                                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Worker → Settings → Builds                   | Production branch `main`, build command empty, deploy command `pnpm run deploy`, preview builds off                          |
| Build API token                              | A token of its own with edit rights to Workers, R2 and D1 only                                                               |
| Worker secret `PAYLOAD_SECRET`               | `openssl rand -hex 32`, passed to `wrangler secret put` through a pipe                                                       |
| Worker secret `TURNSTILE_SECRET_KEY`         | Turnstile → the widget of the [request form](request-form.md) → Secret Key                                                   |
| Worker secret `TELEGRAM_BOT_TOKEN`           | From BotFather, see [notifications.md](notifications.md#how-to-change-it-safely)                                             |
| Worker secret `TELEGRAM_CHAT_ID`             | The person whom the bot writes to                                                                                            |
| Worker secrets `BACKUP_KEY_ID`, `BACKUP_KEY` | Written by a script, see [backup.md](backup.md#how-to-connect-the-storage)                                                   |
| Zero Trust → Identity providers              | Google, and One-time PIN as a spare way in                                                                                   |
| Worker → Settings → Domains & Routes         | The domain and its `www`, which [leads to the domain](../src/lib/main-address.ts)                                            |
| Domain → Security rules                      | One rate limiting rule: the path does not start with `/_next/`, 200 requests in 10 seconds from one IP, block for 10 seconds |
| Domain → SSL/TLS → Edge Certificates         | Always Use HTTPS on. The Worker [leads to HTTPS](../src/lib/main-address.ts) by itself, too                                  |
| Worker → Security → Access                   | The whole Worker, allowed for the owners' addresses                                                                          |

`ZERO_TRUST_TEAM_DOMAIN` and `ZERO_TRUST_AUD` in [wrangler.jsonc](../wrangler.jsonc) tell the Worker whose signature to expect.
They are not secret. While `ZERO_TRUST_AUD` is empty, the admin panel answers 403 to everybody.

## Working with live data

`pnpm live <command>` runs a command against the live database and files. It needs `wrangler login`.
Everything without `pnpm live` stays local.

```bash
pnpm live pnpm user:create name@example.com    # an administrator of the live site
```

## Going back

- **The database, the files or the account are lost:** [backup.md](backup.md#restoring).
- **Bad code:** Worker → Deployments → roll back to the previous version, or revert the pull request.
- **Bad migration:** `pnpm exec wrangler d1 time-travel restore karart-therapy --bookmark=<from the
build log>`. It discards everything saved after that moment, including requests from visitors.
  Bookmarks live for 30 days.

After going back publish anything once in the admin panel. Every version keeps rendered pages of its own, and the
earlier one shows them as they were before it was replaced.

A rollback of the code does not roll the database back. A migration that removes something should go
out one deploy later than the code that stopped using it.

## Decisions and alternatives

- **Workers Builds, not GitHub Actions, deploys.** The Cloudflare token never leaves Cloudflare, so
  the repository holds no secrets at all.
- **Never from a developer's machine.** OpenNext copies the values from `.env` into the Worker. The
  script refuses to run outside Workers Builds or next to an `.env` file.
- **The domain is not in [wrangler.jsonc](../wrangler.jsonc).** With it there, the build token would need rights to the
  domain as well. A deploy leaves the domains of the Worker alone while the file names none. Access protects [every address
  of the Worker](https://developers.cloudflare.com/workers/configuration/cloudflare-access/), also one attached later.
- **`remote` bindings only in a generated file.** With that mark in `wrangler.jsonc`, a local preview
  would work with live data.

## Failure modes

- **Two merges in a row:** their builds may overlap, and D1 has no lock for migrations. Merge the next
  pull request after the previous deploy has finished.
- **"The domain … is behind Cloudflare Access" in a build:** wrangler and OpenNext reach live data
  through temporary sessions with names of their own, `karart-therapy-live-data` and
  `open-next-cache-populate`. Access must protect only the `karart-therapy` Worker. "Protect all
  Workers" would stop every deploy.
- **No build starts after a merge:** the Cloudflare app on GitHub has no access to the repository, and
  Worker → Settings → Builds says that the project is disconnected. Add the repository in GitHub →
  Settings → Applications → Cloudflare Workers and Pages. Merges made before that are not picked up:
  the next one deploys everything.
- **A migration fails:** the deploy stops, the old version keeps running. D1 migrations are not
  atomic, so the database may be half changed: restore the bookmark, then fix the migration.
- **The build fails after a migration:** the old version runs on the new schema until the next deploy.
- **Something published during a deploy is not on the site:** the last step has failed. Publish anything once more: that
  renews every page.
- **Old requests are not deleted:** Worker → Settings → Trigger events must list the schedule from
  [wrangler.jsonc](../wrangler.jsonc), and the logs show the error of the last night.
- **A secret from `secrets.required` in [wrangler.jsonc](../wrangler.jsonc) is not set:** the upload is refused.

Last reviewed: 2026-12-31
