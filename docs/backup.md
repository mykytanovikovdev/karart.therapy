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

[backup.ts](../src/lib/backup/backup.ts) runs in the `scheduled` handler of [worker.ts](../worker.ts).

| In the bucket              | What                               | Kept                                                                                                  |
| -------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `database/2026-12-31.json` | The schema and all rows, one a day | Listed for 30 days, hidden for 30 more                                                                |
| `files/<name>`             | Photos and documents as they are   | While the site has them. A replaced or deleted one, 60 days more: as long as a database that names it |

The rules of the bucket delete what is too old, not the Worker.

A failed copy is reported in Telegram the same night, and the next night tries again. On the first day of a month the bot
says that copies are kept. **If that message does not come, something is broken**, even if there was no other.

## Invariants

1. **Requests of visitors are not copied,** only their empty table: they may hold health data, and no other company needs
   to have them. That includes the table in which a migration rebuilds them. A new collection with private data goes to
   `COPIED_WITHOUT_ROWS` in [database-copy.ts](../src/lib/backup/database-copy.ts); a test fails until somebody decides. The
   addresses of the accounts are copied.
2. **The key of the Worker cannot delete or read,** and the Worker refuses one that can. It can add and hide files. Whoever
   steals it leaves at least 30 days to notice: hidden and replaced versions stay that long.
3. Backblaze counts the checksum of what it keeps, and every night it is compared with the original. A spoiled copy of a
   file is replaced.
4. The database is sent last, so a copy that was cut short does not look complete. When the site has no files at all, there
   is no copy: otherwise the loss of a bucket would hide all of them in the storage, too.
5. All tables are read in one transaction, and restored in one, too.

## Restoring

Something was published or deleted by mistake less than 30 days ago: use Time Travel, see
[deployment.md](deployment.md#going-back). This is for the rest. It never touches the live data: it fills a new database and
a new bucket and refuses those with anything inside.

1. Get ready: `pnpm install`, `pnpm exec wrangler login`. In a new Cloudflare account also create the rest and put the id of
   the database into [wrangler.jsonc](../wrangler.jsonc). The settings are in
   [deployment.md](deployment.md#settings-in-cloudflare), but leave the secrets of the copies until the site is back:
   ```bash
   pnpm exec wrangler d1 create karart-therapy-tags --jurisdiction eu
   pnpm exec wrangler r2 bucket create karart-therapy-cache
   ```
2. Create an empty database and an empty bucket:
   ```bash
   pnpm exec wrangler d1 create karart-therapy-restored --jurisdiction eu
   pnpm exec wrangler r2 bucket create karart-therapy-restored
   ```
3. Backblaze → Application Keys → Add a New Application Key: only the bucket `karart-therapy-backup`, Read Only. Copy the
   key and run the command with **the last day before the trouble**. Without a day it takes the newest copy, which may
   already repeat the damage.
   ```bash
   BACKUP_KEY_ID=<keyID> BACKUP_KEY="$(pbpaste)" pnpm backup:restore <database id> karart-therapy-restored 2026-12-31
   ```
   It names the files that the copy does not have. If it stops half-way, delete both, create them again and repeat.
4. Put the new names and the id into `d1_databases` and `r2_buckets` of `wrangler.jsonc` and merge. The deploy applies newer
   migrations and renders the pages.
5. Delete the key in Backblaze.

## Decisions and alternatives

- **The Worker makes the copy, not GitHub Actions.** GitHub [switches schedules
  off](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) in a public
  repository without activity for 60 days, and it would need a token for the live data.
- **JSON, not an SQL dump.** D1 [limits a statement to 100 KB](https://developers.cloudflare.com/d1/platform/limits/), and a
  long article would not fit. Values are bound instead.
- **The API of Backblaze without a library:** it takes a handful of requests.
- **Not encrypted by us.** Without requests there is nothing secret inside, and a lost key would make every copy useless.

## Failure modes

- **`The site has no files any more`:** the bucket is empty. Restore it, the last good copy is untouched.
- **`b2_authorize_account: 401`:** the key is wrong or deleted. Connect the storage again, see below.
- **`403 storage_cap_exceeded` or `transaction_cap_exceeded`:** the free amount is used up: Backblaze → Caps & Alerts.
- **No message on the first day of a month:** Worker → Settings → Trigger events must list the schedule, and the logs show the
  last night. A Worker stopped by a limit cannot report anything itself. That may happen after several hundred new photos in
  one day; the next night goes on from where it stopped.

## How it is tested

- [backup.test.ts](../tests/int/backup.test.ts): a restored site is compared with the original, row by row. Nothing of a
  request is in a copy, failures are reported, a chosen day gets its own files, a lost bucket does not spoil the storage.
- Not covered: Backblaze itself and [connect-backup.mjs](../scripts/connect-backup.mjs). Rehearse a real restore after
  changing them.
- [admin.spec.ts](../tests/e2e/admin.spec.ts): the built Worker makes a copy by its schedule.
- The storage is played by [backup-storage.ts](../tests/backup-storage.ts).

## How to connect the storage

An account of Backblaze keeps data in the region chosen at registration, and the script accepts only the EU.
Backblaze → Application Keys → Generate New Master Application Key, copy the key and run:

```bash
BACKBLAZE_KEY_ID=<keyID> BACKBLAZE_KEY="$(pbpaste)" node scripts/connect-backup.mjs
```

It creates the private bucket with its rules and a key for the Worker, and stores the key as `BACKUP_KEY_ID` and
`BACKUP_KEY`. Afterwards delete the previous `karart-therapy-worker` key, if there was one, and do
not keep the master key anywhere: it can delete every copy, and generating another one switches it off.

Last reviewed: 2026-12-30
