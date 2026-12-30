# Copies of the site

## Purpose

[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) returns the database to any minute of the last
30 days, but it lives in the same Cloudflare account, and files have nothing like it. A copy in another company survives
the loss of the account, a deleted bucket and a mistake noticed late.

## How it works

```
every night → snapshot of D1 → new and changed files of R2 → the snapshot → Backblaze B2
           ↘ failed → message in Telegram
```

[backup.ts](../src/lib/backup.ts) runs in the `scheduled` handler of [worker.ts](../worker.ts).

| In the bucket              | What                               | Kept                                                             |
| -------------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `database/2026-12-31.json` | The schema and all rows, one a day | Listed for 30 days, hidden for 30 more                           |
| `files/<name>`             | Photos and documents as they are   | While the site has them. A replaced or deleted one, 30 days more |

The rules of the bucket delete what is too old, not the Worker.

A failed copy is reported in Telegram the same night, and the next night tries again. On the first day of a month the bot
says that copies are kept. **If that message does not come, something is broken**, even if there was no other.

## Invariants

1. **Requests of visitors are not copied,** only their empty table: they may hold health data, and no other company needs
   to have them. A new collection with private data goes to `COPIED_WITHOUT_ROWS` in
   [database-copy.ts](../src/lib/database-copy.ts). The addresses of the accounts are copied.
2. **The key of the Worker cannot delete or read.** It can add and hide files. Whoever steals it leaves at least 30 days to
   notice: hidden and replaced versions stay that long.
3. The database is sent last, so a copy of a day always has its files.
4. All tables are read in one transaction, and restored in one, too.

## Restoring

Something was published or deleted by mistake less than 30 days ago: use Time Travel, see
[deployment.md](deployment.md#going-back). This is for the rest. It never touches the live data: it fills a new database and
a new bucket and refuses those with anything inside.

1. Create them:
   ```bash
   pnpm exec wrangler d1 create karart-therapy-restored --jurisdiction eu
   pnpm exec wrangler r2 bucket create karart-therapy-restored
   ```
2. Backblaze → Application Keys → Add a New Application Key: only this bucket, Read Only. Copy the key and run, with the day
   or without it for the last copy:
   ```bash
   BACKUP_KEY_ID=<keyID> BACKUP_KEY="$(pbpaste)" pnpm backup:restore <database id> karart-therapy-restored 2026-12-31
   ```
3. Put the new names and the id into `d1_databases` and `r2_buckets` of [wrangler.jsonc](../wrangler.jsonc) and merge. The
   deploy applies newer migrations and renders the pages.
4. Delete the key in Backblaze.

In a new Cloudflare account first go through the settings in [deployment.md](deployment.md#settings-in-cloudflare).

## Decisions and alternatives

- **The Worker makes the copy, not GitHub Actions.** GitHub [switches schedules
  off](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) in a public
  repository without activity for 60 days, and it would need a token for the live data.
- **JSON, not an SQL dump.** D1 [limits a statement to 100 KB](https://developers.cloudflare.com/d1/platform/limits/), and a
  long article would not fit. Values are bound instead.
- **The API of Backblaze without a library:** five requests, and the checksum of every file is verified on arrival.
- **Not encrypted by us.** Without requests there is nothing secret inside, and a lost key would make every copy useless.

## Failure modes

- **`b2_authorize_account: 401`:** the key is wrong or deleted. Connect the storage again, see below.
- **`403 storage_cap_exceeded` or `transaction_cap_exceeded`:** the free amount is used up: Backblaze → Caps & Alerts.
- **No message on the first day of a month:** Worker → Settings → Trigger events must list the schedule, and the logs show the
  last night. A Worker stopped by a limit cannot report anything itself.

## How it is tested

- [backup.test.ts](../tests/int/backup.test.ts): a restored site is compared with the original, row by row. Nothing of a
  request is in a copy, failures are reported, a chosen day gets its own files.
- [admin.spec.ts](../tests/e2e/admin.spec.ts): the built Worker makes a copy by its schedule.
- The storage is played by [backup-storage.ts](../tests/backup-storage.ts).

## How to connect the storage

An account of Backblaze keeps data in the region chosen at registration, and the script accepts only the EU.
Backblaze → Application Keys → Generate New Master Application Key, copy the key and run:

```bash
BACKBLAZE_KEY_ID=<keyID> BACKBLAZE_KEY="$(pbpaste)" node scripts/connect-backup.mjs
```

It creates the private bucket with its rules and a key for the Worker, and stores the key as `BACKUP_KEY_ID` and
`BACKUP_KEY`. Afterwards delete the previous `karart-therapy-worker` key, if there was one.

Last reviewed: 2026-12-30
